export interface IAclDiagnosticSids {
  login?: string | null;
  principalSid?: string | null;
  societeSids?: string[];
  clientSids?: string[];
  effectiveSids?: string[];
  status?: string | null;
  message?: string | null;
  warnings?: string[];
  tokenAuthorities?: string[];
}

export class Account {
  constructor(
    public activated: boolean,
    public authorities: string[],
    public email: string,
    public firstName: string | null,
    public langKey: string,
    public lastName: string | null,
    public login: string,
    public imageUrl: string | null,
    public sids?: IAclDiagnosticSids | null
  ) {}
}
