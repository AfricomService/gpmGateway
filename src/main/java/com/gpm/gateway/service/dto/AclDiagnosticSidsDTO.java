package com.gpm.gateway.service.dto;

import java.io.Serializable;
import java.util.ArrayList;
import java.util.List;

/**
 * Diagnostic payload representing the authenticated user's resolved ACL SIDs.
 */
public class AclDiagnosticSidsDTO implements Serializable {

    private static final long serialVersionUID = 1L;

    private String login;

    private String principalSid;

    private List<String> societeSids = new ArrayList<>();

    private List<String> clientSids = new ArrayList<>();

    private List<String> effectiveSids = new ArrayList<>();

    private String status;

    private String message;

    private List<String> warnings = new ArrayList<>();

    private List<String> tokenAuthorities = new ArrayList<>();

    public String getLogin() {
        return login;
    }

    public void setLogin(String login) {
        this.login = login;
    }

    public String getPrincipalSid() {
        return principalSid;
    }

    public void setPrincipalSid(String principalSid) {
        this.principalSid = principalSid;
    }

    public List<String> getSocieteSids() {
        return societeSids;
    }

    public void setSocieteSids(List<String> societeSids) {
        this.societeSids = societeSids != null ? societeSids : new ArrayList<>();
    }

    public List<String> getClientSids() {
        return clientSids;
    }

    public void setClientSids(List<String> clientSids) {
        this.clientSids = clientSids != null ? clientSids : new ArrayList<>();
    }

    public List<String> getEffectiveSids() {
        return effectiveSids;
    }

    public void setEffectiveSids(List<String> effectiveSids) {
        this.effectiveSids = effectiveSids != null ? effectiveSids : new ArrayList<>();
    }

    public String getStatus() {
        return status;
    }

    public void setStatus(String status) {
        this.status = status;
    }

    public String getMessage() {
        return message;
    }

    public void setMessage(String message) {
        this.message = message;
    }

    public List<String> getWarnings() {
        return warnings;
    }

    public void setWarnings(List<String> warnings) {
        this.warnings = warnings != null ? warnings : new ArrayList<>();
    }

    public List<String> getTokenAuthorities() {
        return tokenAuthorities;
    }

    public void setTokenAuthorities(List<String> tokenAuthorities) {
        this.tokenAuthorities = tokenAuthorities != null ? tokenAuthorities : new ArrayList<>();
    }
}
