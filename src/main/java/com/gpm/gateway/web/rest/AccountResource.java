package com.gpm.gateway.web.rest;

import com.gpm.gateway.security.SecurityUtils;
import com.gpm.gateway.service.AclDiagnosticService;
import com.gpm.gateway.service.UserService;
import com.gpm.gateway.service.dto.AclDiagnosticSidsDTO;
import com.gpm.gateway.service.dto.AdminUserDTO;
import java.security.Principal;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.security.authentication.AbstractAuthenticationToken;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.server.ServerWebExchange;
import reactor.core.publisher.Mono;

/**
 * REST controller for managing the current user's account.
 */
@RestController
@RequestMapping("/api")
public class AccountResource {

    private static class AccountResourceException extends RuntimeException {

        private static final long serialVersionUID = 1L;

        private AccountResourceException(String message) {
            super(message);
        }
    }

    private final Logger log = LoggerFactory.getLogger(AccountResource.class);

    private final UserService userService;

    private final AclDiagnosticService aclDiagnosticService;

    public AccountResource(UserService userService, AclDiagnosticService aclDiagnosticService) {
        this.userService = userService;
        this.aclDiagnosticService = aclDiagnosticService;
    }

    /**
     * {@code GET  /account} : get the current user along with resolved ACL SIDs diagnostic.
     *
     * @param principal the current user; resolves to {@code null} if not authenticated.
     * @return the current user.
     * @throws AccountResourceException {@code 500 (Internal Server Error)} if the user couldn't be returned.
     */
    @GetMapping("/account")
    @SuppressWarnings("unchecked")
    public Mono<AdminUserDTO> getAccount(Principal principal) {
        if (principal instanceof AbstractAuthenticationToken) {
            AbstractAuthenticationToken authToken = (AbstractAuthenticationToken) principal;
            return userService
                .getUserFromAuthentication(authToken)
                .flatMap(userDto ->
                    aclDiagnosticService
                        .getCurrentUserSids(authToken)
                        .map(sids -> {
                            userDto.setSids(sids);
                            return userDto;
                        })
                );
        } else {
            throw new AccountResourceException("User could not be found");
        }
    }

    /**
     * {@code GET  /acl-diagnostic/me/sids} : get only the current user's resolved ACL SIDs diagnostic.
     */
    @GetMapping("/acl-diagnostic/me/sids")
    public Mono<AclDiagnosticSidsDTO> getCurrentUserSids(Principal principal) {
        if (principal instanceof AbstractAuthenticationToken) {
            return aclDiagnosticService.getCurrentUserSids((AbstractAuthenticationToken) principal);
        } else {
            throw new AccountResourceException("User could not be found");
        }
    }

    /**
     * {@code GET  /authenticate} : check if the user is authenticated, and return its login.
     *
     * @param request the HTTP request.
     * @return the login if the user is authenticated.
     */
    @GetMapping("/authenticate")
    public Mono<String> isAuthenticated(ServerWebExchange request) {
        log.debug("REST request to check if the current user is authenticated");
        return request.getPrincipal().map(Principal::getName);
    }
}
