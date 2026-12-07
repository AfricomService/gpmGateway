package com.gpm.gateway.service;

import com.gpm.gateway.service.dto.AclDiagnosticSidsDTO;
import java.time.Duration;
import java.util.*;
import java.util.stream.Collectors;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.ObjectProvider;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.cloud.client.ServiceInstance;
import org.springframework.cloud.client.discovery.DiscoveryClient;
import org.springframework.security.authentication.AbstractAuthenticationToken;
import org.springframework.security.core.GrantedAuthority;
import org.springframework.security.oauth2.client.OAuth2AuthorizedClient;
import org.springframework.security.oauth2.client.ReactiveOAuth2AuthorizedClientService;
import org.springframework.security.oauth2.client.authentication.OAuth2AuthenticationToken;
import org.springframework.security.oauth2.server.resource.authentication.JwtAuthenticationToken;
import org.springframework.stereotype.Service;
import org.springframework.web.reactive.function.client.WebClient;
import reactor.core.publisher.Mono;

/**
 * Fetches ACL SID diagnostics for the authenticated user from projectService,
 * degrading gracefully if projectService or discovery is unavailable.
 */
@Service
public class AclDiagnosticService {

    private static final String PROJECT_SERVICE_ID = "projectservice";
    private static final String DIAGNOSTIC_PATH = "/api/acl-diagnostic/me/sids";
    private static final Duration REQUEST_TIMEOUT = Duration.ofSeconds(3);

    private final Logger log = LoggerFactory.getLogger(AclDiagnosticService.class);

    private final ObjectProvider<DiscoveryClient> discoveryClientProvider;
    private final ObjectProvider<ReactiveOAuth2AuthorizedClientService> authorizedClientServiceProvider;
    private final WebClient webClient;
    private final String fallbackProjectServiceUrl;

    public AclDiagnosticService(
        ObjectProvider<DiscoveryClient> discoveryClientProvider,
        ObjectProvider<ReactiveOAuth2AuthorizedClientService> authorizedClientServiceProvider,
        WebClient.Builder webClientBuilder,
        @Value("${application.project-service-url:}") String fallbackProjectServiceUrl
    ) {
        this.discoveryClientProvider = discoveryClientProvider;
        this.authorizedClientServiceProvider = authorizedClientServiceProvider;
        this.webClient = webClientBuilder.build();
        this.fallbackProjectServiceUrl = fallbackProjectServiceUrl == null ? "" : fallbackProjectServiceUrl.trim();
    }

    public Mono<AclDiagnosticSidsDTO> getCurrentUserSids(AbstractAuthenticationToken authToken) {
        if (authToken == null) {
            return Mono.just(buildFallback(null, "Utilisateur non authentifié."));
        }

        Optional<String> baseUrlOpt = resolveProjectServiceBaseUrl();
        if (baseUrlOpt.isEmpty()) {
            return Mono.just(buildFallback(authToken, "Service projectService introuvable via DiscoveryClient."));
        }

        String targetUrl = baseUrlOpt.get() + DIAGNOSTIC_PATH;
        return resolveAccessToken(authToken)
            .flatMap(token ->
                webClient
                    .get()
                    .uri(targetUrl)
                    .headers(headers -> headers.setBearerAuth(token))
                    .retrieve()
                    .bodyToMono(AclDiagnosticSidsDTO.class)
                    .timeout(REQUEST_TIMEOUT)
            )
            .switchIfEmpty(Mono.defer(() -> Mono.just(buildFallback(authToken, "Jeton OAuth2 absent pour appeler projectService."))))
            .onErrorResume(ex -> {
                log.debug("Failed to retrieve ACL SIDs from {}: {}", targetUrl, ex.getMessage());
                return Mono.just(buildFallback(authToken, "projectService indisponible : " + ex.getMessage()));
            });
    }

    private Optional<String> resolveProjectServiceBaseUrl() {
        DiscoveryClient discoveryClient = discoveryClientProvider.getIfAvailable();
        if (discoveryClient != null) {
            List<ServiceInstance> instances = discoveryClient.getInstances(PROJECT_SERVICE_ID);
            if (instances == null || instances.isEmpty()) {
                instances = discoveryClient.getInstances(PROJECT_SERVICE_ID.toUpperCase(Locale.ROOT));
            }
            if (instances != null && !instances.isEmpty() && instances.get(0).getUri() != null) {
                return Optional.of(instances.get(0).getUri().toString().replaceAll("/+$", ""));
            }
        }
        if (!fallbackProjectServiceUrl.isEmpty()) {
            return Optional.of(fallbackProjectServiceUrl.replaceAll("/+$", ""));
        }
        return Optional.empty();
    }

    private Mono<String> resolveAccessToken(AbstractAuthenticationToken authToken) {
        if (authToken instanceof JwtAuthenticationToken) {
            return Mono.justOrEmpty(((JwtAuthenticationToken) authToken).getToken().getTokenValue());
        }
        if (authToken instanceof OAuth2AuthenticationToken) {
            ReactiveOAuth2AuthorizedClientService clientService = authorizedClientServiceProvider.getIfAvailable();
            if (clientService == null) {
                return Mono.empty();
            }
            OAuth2AuthenticationToken oauth2Token = (OAuth2AuthenticationToken) authToken;
            return clientService
                .<OAuth2AuthorizedClient>loadAuthorizedClient(oauth2Token.getAuthorizedClientRegistrationId(), oauth2Token.getName())
                .mapNotNull(client -> client.getAccessToken() != null ? client.getAccessToken().getTokenValue() : null);
        }
        return Mono.empty();
    }

    private AclDiagnosticSidsDTO buildFallback(AbstractAuthenticationToken authToken, String warning) {
        AclDiagnosticSidsDTO dto = new AclDiagnosticSidsDTO();
        String login = extractLogin(authToken);
        dto.setLogin(login);
        if (login != null && !login.isBlank()) {
            String normalized = login.trim().toLowerCase(Locale.ROOT);
            dto.setPrincipalSid(normalized);
            dto.setEffectiveSids(List.of("USER:" + normalized));
        }
        if (authToken != null) {
            dto.setTokenAuthorities(
                authToken.getAuthorities().stream().map(GrantedAuthority::getAuthority).distinct().sorted().collect(Collectors.toList())
            );
        }
        dto.setStatus("WARNING");
        dto.setMessage("SID personnel résolu localement (SIDs sociétés indisponibles).");
        if (warning != null && !warning.isBlank()) {
            dto.setWarnings(List.of(warning));
        }
        return dto;
    }

    private String extractLogin(AbstractAuthenticationToken authToken) {
        if (authToken == null) {
            return null;
        }
        Object preferredUsername = null;
        if (authToken instanceof OAuth2AuthenticationToken) {
            preferredUsername = ((OAuth2AuthenticationToken) authToken).getPrincipal().getAttributes().get("preferred_username");
        } else if (authToken instanceof JwtAuthenticationToken) {
            preferredUsername = ((JwtAuthenticationToken) authToken).getTokenAttributes().get("preferred_username");
        }
        if (preferredUsername instanceof String && !((String) preferredUsername).isBlank()) {
            return (String) preferredUsername;
        }
        return authToken.getName();
    }
}
