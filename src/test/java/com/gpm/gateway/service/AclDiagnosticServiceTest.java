package com.gpm.gateway.service;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.Mockito.*;

import com.gpm.gateway.service.dto.AclDiagnosticSidsDTO;
import java.time.Instant;
import java.util.Collections;
import java.util.List;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.ObjectProvider;
import org.springframework.cloud.client.discovery.DiscoveryClient;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.security.oauth2.client.ReactiveOAuth2AuthorizedClientService;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.security.oauth2.server.resource.authentication.JwtAuthenticationToken;
import org.springframework.web.reactive.function.client.WebClient;

class AclDiagnosticServiceTest {

    @Test
    @SuppressWarnings("unchecked")
    void shouldReturnFallbackDiagnosticWhenProjectServiceNotDiscovered() {
        ObjectProvider<DiscoveryClient> discoveryProvider = mock(ObjectProvider.class);
        ObjectProvider<ReactiveOAuth2AuthorizedClientService> authClientProvider = mock(ObjectProvider.class);
        DiscoveryClient discoveryClient = mock(DiscoveryClient.class);

        when(discoveryProvider.getIfAvailable()).thenReturn(discoveryClient);
        when(discoveryClient.getInstances("projectservice")).thenReturn(Collections.emptyList());
        when(discoveryClient.getInstances("PROJECTSERVICE")).thenReturn(Collections.emptyList());

        AclDiagnosticService service = new AclDiagnosticService(discoveryProvider, authClientProvider, WebClient.builder(), "");

        Jwt jwt = Jwt
            .withTokenValue("mock-token")
            .header("alg", "none")
            .subject("sub-1")
            .claim("preferred_username", "040002")
            .issuedAt(Instant.now())
            .expiresAt(Instant.now().plusSeconds(300))
            .build();
        JwtAuthenticationToken token = new JwtAuthenticationToken(
            jwt,
            List.of(new SimpleGrantedAuthority("ROLE_USER"), new SimpleGrantedAuthority("ROLE_Can_Create_WO")),
            "040002"
        );

        AclDiagnosticSidsDTO result = service.getCurrentUserSids(token).block();

        assertThat(result).isNotNull();
        assertThat(result.getLogin()).isEqualTo("040002");
        assertThat(result.getPrincipalSid()).isEqualTo("040002");
        assertThat(result.getEffectiveSids()).containsExactly("USER:040002");
        assertThat(result.getTokenAuthorities()).containsExactly("ROLE_Can_Create_WO", "ROLE_USER");
        assertThat(result.getStatus()).isEqualTo("WARNING");
        assertThat(result.getWarnings()).isNotEmpty();
    }
}
