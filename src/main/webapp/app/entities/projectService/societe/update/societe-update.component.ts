import { Component, OnInit, TemplateRef, ViewChild } from '@angular/core';
import { HttpResponse } from '@angular/common/http';
import { ActivatedRoute, Router } from '@angular/router';
import { Location } from '@angular/common';
import { Observable } from 'rxjs';
import { finalize } from 'rxjs/operators';

import { SocieteFormService, SocieteFormGroup } from './societe-form.service';
import { ISociete } from '../societe.model';
import { SocieteService } from '../service/societe.service';
import { IContactSociete } from '../contact-societe.model';
import { IPersonne } from '../personne.model'; // adjust path/name to match your actual model

import { IRoleContactSociete } from '../role-contact-societe.model';
import { IUserAuthSociete } from '../user-auth-societe.model';
import { IAssignRole } from '../assign-role.model';
import { NgbModal, NgbModalRef } from '@ng-bootstrap/ng-bootstrap';

import { IAgence } from 'app/entities/projectService/agence/agence.model'; // adjust path if needed

type AccordionSection = 'general' | 'coordonnees' | 'agences' | 'contacts';

@Component({
  selector: 'jhi-societe-update',
  templateUrl: './societe-update.component.html',
  styleUrls: ['./societe-update.component.scss'],
})
export class SocieteUpdateComponent implements OnInit {
  isSaving = false;
  societe: ISociete | null = null;

  // ── Agences associées ─────────────────────────────────────────
  agencesAssociees: IAgence[] = [];
  isLoadingAgences = false;
  agencesSearchTerm = '';
  selectedAgences: Record<number, number> = {};
  isAssigningAgenceContactId: number | null = null;

  // ── Roles Contacts Société ─────────────────────────────────────
  roles: IRoleContactSociete[] = [];
  assignments: IUserAuthSociete[] = [];

  selectedRoles: Record<number, number> = {};
  isAssigningRoleContactId: number | null = null;

  // === Gestion de l'accordéon ===
  openSections: Set<AccordionSection> = new Set(['general', 'coordonnees', 'agences', 'contacts']);

  contactsSearchTerm = '';
  isDeletingContactId: number | null = null;

  // ── Filtres avancés contacts (rôle / agence) ───────────────────
  @ViewChild('contactsFilterModal') contactsFilterModal!: TemplateRef<unknown>;
  filterRoleIds: number[] = []; // filtres appliqués
  filterAgenceIds: number[] = [];
  tmpFilterRoleIds: number[] = []; // filtres en cours d'édition dans le modal
  tmpFilterAgenceIds: number[] = [];
  filterAgenceSearchTerm = '';

  isExportingContacts = false;

  // ── Contacts Associés ─────────────────────────────────────────
  contactsAssocies: IContactSociete[] = [];
  isLoadingContacts = false;

  // ── Import depuis OrgaCare ──────────────────────────────────────
  showOrgaModal = false;

  isLoadingOrgaSocietes = false;
  orgaSocietes: ISociete[] = [];
  societeSearchTerm = '';

  selectedOrgaSociete: ISociete | null = null;

  isLoadingOrgaPersonnes = false;
  orgaPersonnes: IPersonne[] = [];
  personneSearchTerm = '';

  selectedPersonnes: IPersonne[] = [];

  isImportingPersonnes = false;
  importError = false;

  editForm: SocieteFormGroup = this.societeFormService.createSocieteFormGroup();

  successMessage: string | null = null;
  @ViewChild('contactSocieteModal') contactSocieteModal!: TemplateRef<unknown>;
  @ViewChild('keycloakResultModal') keycloakResultModal!: TemplateRef<unknown>;

  editingContactSociete: IContactSociete | null = null;
  newContactSociete: Partial<IContactSociete> = {};

  creatingKeycloakUser = false;
  resettingPassword = false;
  keycloakResult: { success: boolean; nomPrenom?: string; login?: string; password?: string; message?: string } | null = null;

  isCreatingContact = false;

  contactToDelete?: IContactSociete;
  private deleteModalRef?: NgbModalRef;

  private successMessageTimeout: ReturnType<typeof setTimeout> | null = null;

  expandedAgences: Record<number, boolean> = {};
  expandedRoles: Record<number, boolean> = {};

  constructor(
    protected societeService: SocieteService,
    protected societeFormService: SocieteFormService,
    protected activatedRoute: ActivatedRoute,
    protected router: Router, // <-- add
    protected location: Location, // <-- add
    protected modalService: NgbModal
  ) {}

  toggleAgencePanel(id: number): void {
    this.expandedAgences[id] = !this.expandedAgences[id];
  }

  toggleRolesPanel(id: number): void {
    this.expandedRoles[id] = !this.expandedRoles[id];
  }

  openDeleteContactModal(content: any, contact: IContactSociete): void {
    this.contactToDelete = contact;
    this.deleteModalRef = this.modalService.open(content, {
      centered: true,
      backdrop: 'static',
    });
  }

  confirmDeleteContact(): void {
    if (!this.contactToDelete?.id) {
      return;
    }

    this.isDeletingContactId = this.contactToDelete.id;

    this.societeService
      .deleteContact(this.contactToDelete.id)
      .pipe(finalize(() => (this.isDeletingContactId = null)))
      .subscribe({
        next: () => {
          this.deleteModalRef?.close();
          this.contactToDelete = undefined;
          this.loadContactsAssocies();
        },
      });
  }

  openCreateContactModal(): void {
    this.isCreatingContact = true;
    this.editingContactSociete = null;

    this.newContactSociete = {
      matricule: '',
      nomPrenom: '',
      email: '',
      numTel: '',
      cin: '',
      agenceId: null,
    };

    this.modalService.open(this.contactSocieteModal, {
      size: 'lg',
      backdrop: 'static',
      centered: true,
    });
  }

  openContactSocieteModal(contact: IContactSociete): void {
    this.isCreatingContact = false;

    this.editingContactSociete = contact;
    this.newContactSociete = { ...contact };

    this.modalService.open(this.contactSocieteModal, {
      size: 'lg',
      backdrop: 'static',
      centered: true,
    });
  }

  createContactSociete(modal: any): void {
    if (!this.societe?.id || !this.newContactSociete.nomPrenom?.trim()) {
      return;
    }

    const contactToCreate: IContactSociete = {
      matricule: this.newContactSociete.matricule ?? null,
      nomPrenom: this.newContactSociete.nomPrenom.trim(),
      email: this.newContactSociete.email ?? null,
      numTel: this.newContactSociete.numTel ?? null,
      societeId: this.societe.id,
      cin: this.newContactSociete.cin ?? null,
      agenceId: this.newContactSociete.agenceId ?? null,
    } as IContactSociete;

    this.societeService.createContact(contactToCreate).subscribe({
      next: () => {
        this.loadContactsAssocies();
        modal.close();
      },
      error: () => {
        // Optional: show an error toast
      },
    });
  }

  saveContactSociete(modal: any): void {
    if (!this.editingContactSociete?.id || !this.newContactSociete.nomPrenom?.trim()) {
      return;
    }

    const contactToUpdate: IContactSociete = {
      ...this.editingContactSociete,
      matricule: this.newContactSociete.matricule ?? null,
      nomPrenom: this.newContactSociete.nomPrenom.trim(),
      email: this.newContactSociete.email ?? null,
      numTel: this.newContactSociete.numTel ?? null,
      cin: this.newContactSociete.cin ?? null,
      agenceId: this.newContactSociete.agenceId ?? null,
    };

    this.societeService.updateContact(contactToUpdate).subscribe({
      next: res => {
        // Keep the modal's local reference in sync (status, etc. stay from server response)
        if (res.body) {
          this.editingContactSociete = res.body;
          this.newContactSociete = { ...res.body };
        }
        this.loadContactsAssocies();
        modal.close();
      },
      error: () => {
        // Optionnel : notifier l'utilisateur via jhi-alert-error ou toast
      },
    });
  }

  createContactSocieteKeycloakUser(): void {
    if (!this.editingContactSociete?.id) {
      return;
    }
    this.creatingKeycloakUser = true;
    this.societeService.createContactKeycloakUser(this.editingContactSociete.id).subscribe({
      next: res => {
        this.creatingKeycloakUser = false;
        const result = res.body;
        const updated = result?.contactSociete;
        this.editingContactSociete = updated ?? this.editingContactSociete;
        this.loadContactsAssocies();

        this.keycloakResult = {
          success: true,
          nomPrenom: updated?.nomPrenom ?? undefined,
          login: updated?.matricule ?? undefined,
          password: result?.generatedPassword ?? undefined,
        };
        this.modalService.open(this.keycloakResultModal, { size: 'md', backdrop: 'static', centered: true });
      },
      error: err => {
        this.creatingKeycloakUser = false;
        this.keycloakResult = {
          success: false,
          message: err.error?.detail ?? err.error?.title ?? 'Erreur lors de la création de l’utilisateur Keycloak',
        };
        this.modalService.open(this.keycloakResultModal, { size: 'md', backdrop: 'static', centered: true });
      },
    });
  }

  resetContactSocietePassword(): void {
    if (!this.editingContactSociete?.id) {
      return;
    }
    this.resettingPassword = true;
    this.societeService.resetContactKeycloakPassword(this.editingContactSociete.id).subscribe({
      next: res => {
        this.resettingPassword = false;
        const result = res.body;
        this.keycloakResult = {
          success: true,
          nomPrenom: result?.contactSociete?.nomPrenom ?? undefined,
          login: result?.contactSociete?.matricule ?? undefined,
          password: result?.generatedPassword ?? undefined,
        };
        this.modalService.open(this.keycloakResultModal, { size: 'md', backdrop: 'static', centered: true });
      },
      error: err => {
        this.resettingPassword = false;
        this.keycloakResult = {
          success: false,
          message: err.error?.detail ?? err.error?.title ?? 'Erreur lors de la réinitialisation du mot de passe',
        };
        this.modalService.open(this.keycloakResultModal, { size: 'md', backdrop: 'static', centered: true });
      },
    });
  }

  ngOnInit(): void {
    this.activatedRoute.data.subscribe(({ societe }) => {
      this.societe = societe;
      if (societe) {
        this.updateForm(societe);
        this.loadContactsAssocies();
        this.loadAgencesAssociees();
        this.loadRoles();
        this.loadAssignments();
      }
    });
  }

  loadRoles(): void {
    this.societeService.getRoles().subscribe({
      next: roles => {
        this.roles = roles;
      },
      error: () => {
        this.roles = [];
      },
    });
  }

  loadAssignments(): void {
    if (!this.societe?.id) {
      return;
    }

    this.societeService.getAssignments(this.societe.id).subscribe({
      next: assignments => {
        this.assignments = assignments;
      },
      error: () => {
        this.assignments = [];
      },
    });
  }

  getContactRoles(contactId: number): IRoleContactSociete[] {
    const roleIds = this.assignments.filter(a => a.contactSocieteId === contactId).map(a => a.roleContactSocieteId);

    return this.roles.filter(role => role.id && roleIds.includes(role.id));
  }

  hasRole(contactId: number): boolean {
    return this.getContactRoles(contactId).length > 0;
  }

  assignRole(contactId: number): void {
    if (!this.societe?.id) {
      return;
    }

    const roleId = this.selectedRoles[contactId];

    if (!roleId) {
      return;
    }

    this.isAssigningRoleContactId = contactId;

    const body: IAssignRole = {
      societeId: this.societe.id,
      contactSocieteId: contactId,
      roleContactSocieteId: roleId,
    };

    this.societeService
      .assignRole(body)
      .pipe(finalize(() => (this.isAssigningRoleContactId = null)))
      .subscribe({
        next: () => {
          delete this.selectedRoles[contactId];
          this.loadAssignments();
        },
      });
  }

  getAvailableRolesForContact(contactId: number): IRoleContactSociete[] {
    const assignedIds = this.getContactRoles(contactId).map(r => r.id);
    return this.roles.filter(role => !assignedIds.includes(role.id));
  }

  isRoleAssignedToContact(contactId: number, roleId: number): boolean {
    return this.assignments.some(a => a.contactSocieteId === contactId && a.roleContactSocieteId === roleId);
  }

  removeRole(contactId: number, roleId: number): void {
    if (!this.societe?.id) {
      return;
    }
    this.isAssigningRoleContactId = contactId;
    this.societeService
      .unassignRole(this.societe.id, contactId, roleId)
      .pipe(finalize(() => (this.isAssigningRoleContactId = null)))
      .subscribe({ next: () => this.loadAssignments() });
  }

  onToggleContactRole(contactId: number, roleId: number, checked: boolean): void {
    if (!this.societe?.id) {
      return;
    }

    if (checked) {
      this.societeService
        .assignRole({ societeId: this.societe.id, contactSocieteId: contactId, roleContactSocieteId: roleId })
        .subscribe({ next: () => this.loadAssignments() });
    } else {
      this.societeService.unassignRole(this.societe.id, contactId, roleId).subscribe({ next: () => this.loadAssignments() });
    }
  }

  // === Accordéon ===
  toggleSection(section: AccordionSection): void {
    if (this.openSections.has(section)) {
      this.openSections.delete(section);
    } else {
      this.openSections.add(section);
    }
  }

  isSectionOpen(section: AccordionSection): boolean {
    return this.openSections.has(section);
  }

  // ── Contacts Associés ─────────────────────────────────────────
  loadContactsAssocies(): void {
    if (!this.societe?.id) {
      return;
    }

    this.isLoadingContacts = true;

    this.societeService
      .searchContactsAdvanced({
        societeId: this.societe.id,
        term: this.contactsSearchTerm,
        roleIds: this.filterRoleIds,
        agenceIds: this.filterAgenceIds,
      })
      .pipe(finalize(() => (this.isLoadingContacts = false)))
      .subscribe({
        next: (res: HttpResponse<IContactSociete[]>) => {
          this.contactsAssocies = res.body ?? [];
        },
        error: () => {
          this.contactsAssocies = [];
        },
      });
  }

  onContactsSearchChange(value: string): void {
    this.contactsSearchTerm = value;
    this.loadContactsAssocies();
  }

  // ── Filtres avancés (rôle / agence) ───────────────────────────
  get activeContactsFiltersCount(): number {
    return this.filterRoleIds.length + this.filterAgenceIds.length;
  }

  get hasActiveContactsSearch(): boolean {
    return this.activeContactsFiltersCount > 0 || !!this.contactsSearchTerm.trim();
  }

  get filteredAgencesForFilter(): IAgence[] {
    const term = this.filterAgenceSearchTerm.trim().toLowerCase();
    if (!term) {
      return this.agencesAssociees;
    }
    return this.agencesAssociees.filter(
      a => (a.designation ?? '').toLowerCase().includes(term) || (a.ville ?? '').toLowerCase().includes(term)
    );
  }

  openContactsFilterModal(): void {
    this.tmpFilterRoleIds = [...this.filterRoleIds];
    this.tmpFilterAgenceIds = [...this.filterAgenceIds];
    this.filterAgenceSearchTerm = '';
    this.modalService.open(this.contactsFilterModal, { size: 'lg', centered: true });
  }

  isTmpRoleSelected(roleId: number): boolean {
    return this.tmpFilterRoleIds.includes(roleId);
  }

  toggleTmpRole(roleId: number): void {
    this.tmpFilterRoleIds = this.isTmpRoleSelected(roleId)
      ? this.tmpFilterRoleIds.filter(id => id !== roleId)
      : [...this.tmpFilterRoleIds, roleId];
  }

  isTmpAgenceSelected(agenceId: number): boolean {
    return this.tmpFilterAgenceIds.includes(agenceId);
  }

  toggleTmpAgence(agenceId: number): void {
    this.tmpFilterAgenceIds = this.isTmpAgenceSelected(agenceId)
      ? this.tmpFilterAgenceIds.filter(id => id !== agenceId)
      : [...this.tmpFilterAgenceIds, agenceId];
  }

  applyContactsFilters(modal: NgbModalRef): void {
    this.filterRoleIds = [...this.tmpFilterRoleIds];
    this.filterAgenceIds = [...this.tmpFilterAgenceIds];
    modal.close();
    this.loadContactsAssocies();
  }

  resetContactsFilters(modal?: NgbModalRef): void {
    this.filterRoleIds = [];
    this.filterAgenceIds = [];
    this.tmpFilterRoleIds = [];
    this.tmpFilterAgenceIds = [];
    modal?.close();
    this.loadContactsAssocies();
  }

  removeFilterRole(roleId: number): void {
    this.filterRoleIds = this.filterRoleIds.filter(id => id !== roleId);
    this.loadContactsAssocies();
  }

  removeFilterAgence(agenceId: number): void {
    this.filterAgenceIds = this.filterAgenceIds.filter(id => id !== agenceId);
    this.loadContactsAssocies();
  }

  getRoleLabel(roleId: number): string {
    return this.roles.find(r => r.id === roleId)?.label ?? `Rôle #${roleId}`;
  }

  getAgenceLabel(agenceId: number): string {
    return this.agencesAssociees.find(a => a.id === agenceId)?.designation ?? `Agence #${agenceId}`;
  }

  // ── Export Excel contacts ─────────────────────────────────────
  exportContactsExcel(): void {
    if (!this.societe?.id || this.isExportingContacts) {
      return;
    }
    this.isExportingContacts = true;

    this.societeService
      .exportContactsExcel({
        societeId: this.societe.id,
        term: this.contactsSearchTerm,
        roleIds: this.filterRoleIds,
        agenceIds: this.filterAgenceIds,
      })
      .pipe(finalize(() => (this.isExportingContacts = false)))
      .subscribe({
        next: res => {
          if (!res.body) {
            return;
          }
          const identifiant = this.societe?.identifiantUnique ?? String(this.societe?.id ?? '');
          const today = new Date().toISOString().slice(0, 10); // AAAA-MM-JJ
          const filename = `contacts_${identifiant}_${today}.xlsx`.replace(/[\\/:*?"<>|\s]+/g, '_');

          const url = window.URL.createObjectURL(res.body);
          const link = document.createElement('a');
          link.href = url;
          link.download = filename;
          link.click();
          window.URL.revokeObjectURL(url);
        },
      });
  }

  deleteContact(contact: IContactSociete): void {
    if (!contact.id) {
      return;
    }
    this.isDeletingContactId = contact.id;
    this.societeService
      .deleteContact(contact.id)
      .pipe(finalize(() => (this.isDeletingContactId = null)))
      .subscribe({
        next: () => this.loadContactsAssocies(),
      });
  }

  // ── Import depuis OrgaCare ──────────────────────────────────────
  openOrgaModal(): void {
    this.showOrgaModal = true;
    this.selectedOrgaSociete = null;
    this.orgaPersonnes = [];
    this.selectedPersonnes = [];
    this.societeSearchTerm = '';
    this.personneSearchTerm = '';
    this.importError = false;
    this.loadOrgaSocietes();
  }

  closeOrgaModal(): void {
    this.showOrgaModal = false;
    this.selectedOrgaSociete = null;
    this.orgaPersonnes = [];
    this.selectedPersonnes = [];
  }

  loadOrgaSocietes(): void {
    this.isLoadingOrgaSocietes = true;
    this.societeService
      .queryOrgaSoc()
      .pipe(finalize(() => (this.isLoadingOrgaSocietes = false)))
      .subscribe({
        next: (res: HttpResponse<ISociete[]>) => {
          this.orgaSocietes = res.body ?? [];
        },
        error: () => {
          this.orgaSocietes = [];
        },
      });
  }

  get filteredOrgaSocietes(): ISociete[] {
    const term = this.societeSearchTerm.trim().toLowerCase();
    if (!term) {
      return this.orgaSocietes;
    }
    return this.orgaSocietes.filter(s => (s.raisonSociale ?? '').toLowerCase().includes(term));
  }

  get filteredOrgaPersonnes(): IPersonne[] {
    const term = this.personneSearchTerm.trim().toLowerCase();
    if (!term) {
      return this.orgaPersonnes;
    }
    return this.orgaPersonnes.filter(p => (p.nomPrenom ?? '').toLowerCase().includes(term) || (p.email ?? '').toLowerCase().includes(term));
  }

  onSocieteSearchChange(value: string): void {
    this.societeSearchTerm = value;
  }

  onPersonneSearchChange(value: string): void {
    this.personneSearchTerm = value;
  }

  selectOrgaSociete(societe: ISociete): void {
    this.selectedOrgaSociete = societe;
    this.personneSearchTerm = '';
    this.loadPersonnesFor(societe);
  }

  loadPersonnesFor(societe: ISociete): void {
    if (!societe.id) {
      this.orgaPersonnes = [];
      return;
    }

    this.isLoadingOrgaPersonnes = true;
    this.societeService
      .getPersonnesBySocieteId({ societeId: societe.id })
      .pipe(finalize(() => (this.isLoadingOrgaPersonnes = false)))
      .subscribe({
        next: res => {
          this.orgaPersonnes = res.body ?? [];
        },
        error: () => {
          this.orgaPersonnes = [];
        },
      });
  }

  // ── Sélection des personnes ─────────────────────────────────────
  isPersonneSelected(personne: IPersonne): boolean {
    return this.selectedPersonnes.some(p => p.id === personne.id);
  }

  togglePersonneSelection(personne: IPersonne): void {
    if (this.isPersonneSelected(personne)) {
      this.selectedPersonnes = this.selectedPersonnes.filter(p => p.id !== personne.id);
    } else {
      this.selectedPersonnes = [...this.selectedPersonnes, personne];
    }
  }

  removeSelectedPersonne(personne: IPersonne): void {
    this.selectedPersonnes = this.selectedPersonnes.filter(p => p.id !== personne.id);
  }

  // ── Import / Assignation ─────────────────────────────────────────
  confirmImportPersonnes(): void {
    if (!this.societe?.id || this.selectedPersonnes.length === 0) {
      return;
    }

    this.isImportingPersonnes = true;
    this.importError = false;

    this.societeService
      .assignContactSocieteFromOrgaCare(this.societe.id, this.selectedPersonnes)
      .pipe(finalize(() => (this.isImportingPersonnes = false)))
      .subscribe({
        next: () => {
          this.closeOrgaModal();
          this.loadContactsAssocies();
        },
        error: () => {
          this.importError = true;
        },
      });
  }

  previousState(): void {
    window.history.back();
  }

  save(): void {
    this.isSaving = true;
    const societe = this.societeFormService.getSociete(this.editForm);
    const isCreation = societe.id === null;

    if (!isCreation) {
      this.subscribeToSaveResponse(this.societeService.update(societe), isCreation);
    } else {
      this.subscribeToSaveResponse(this.societeService.create(societe), isCreation);
    }
  }

  areAllFilteredPersonnesSelected(): boolean {
    return (
      this.filteredOrgaPersonnes.length > 0 &&
      this.filteredOrgaPersonnes.every(person => this.selectedPersonnes.some(selected => selected.id === person.id))
    );
  }

  areSomeFilteredPersonnesSelected(): boolean {
    const selectedCount = this.filteredOrgaPersonnes.filter(person =>
      this.selectedPersonnes.some(selected => selected.id === person.id)
    ).length;

    return selectedCount > 0 && selectedCount < this.filteredOrgaPersonnes.length;
  }

  toggleSelectAllFiltered(): void {
    if (this.areAllFilteredPersonnesSelected()) {
      // Unselect only the currently filtered personnes
      this.selectedPersonnes = this.selectedPersonnes.filter(
        selected => !this.filteredOrgaPersonnes.some(person => person.id === selected.id)
      );
    } else {
      // Add only missing personnes
      this.filteredOrgaPersonnes.forEach(person => {
        if (!this.selectedPersonnes.some(selected => selected.id === person.id)) {
          this.selectedPersonnes.push(person);
        }
      });
    }
  }

  dismissSuccessMessage(): void {
    this.successMessage = null;
    if (this.successMessageTimeout) {
      clearTimeout(this.successMessageTimeout);
    }
  }

  // ── Agences associées ─────────────────────────────────────────
  loadAgencesAssociees(): void {
    if (!this.societe?.id) {
      return;
    }
    this.isLoadingAgences = true;
    this.societeService
      .queryAgencesBySocieteId(this.societe.id)
      .pipe(finalize(() => (this.isLoadingAgences = false)))
      .subscribe({
        next: res => (this.agencesAssociees = res.body ?? []),
        error: () => (this.agencesAssociees = []),
      });
  }

  get filteredAgencesAssociees(): IAgence[] {
    const term = this.agencesSearchTerm.trim().toLowerCase();
    if (!term) {
      return this.agencesAssociees;
    }
    return this.agencesAssociees.filter(
      a =>
        (a.designation ?? '').toLowerCase().includes(term) ||
        (a.identifiantUnique ?? '').toLowerCase().includes(term) ||
        (a.ville ?? '').toLowerCase().includes(term)
    );
  }

  onAgencesSearchChange(value: string): void {
    this.agencesSearchTerm = value;
  }

  // ── Agence d'un contact ───────────────────────────────────────
  getAgenceOfContact(contact: IContactSociete): IAgence | undefined {
    return contact.agenceId ? this.agencesAssociees.find(a => a.id === contact.agenceId) : undefined;
  }

  assignAgence(contact: IContactSociete): void {
    const agenceId = contact.id ? this.selectedAgences[contact.id] : undefined;
    if (!agenceId) {
      return;
    }
    this.updateContactAgence(contact, agenceId);
  }

  removeAgence(contact: IContactSociete): void {
    this.updateContactAgence(contact, null);
  }

  private updateContactAgence(contact: IContactSociete, agenceId: number | null): void {
    if (!contact.id) {
      return;
    }
    this.isAssigningAgenceContactId = contact.id;
    this.societeService
      .updateContact({ ...contact, agenceId })
      .pipe(finalize(() => (this.isAssigningAgenceContactId = null)))
      .subscribe({
        next: () => {
          delete this.selectedAgences[contact.id!];
          this.loadContactsAssocies();
        },
      });
  }

  protected subscribeToSaveResponse(result: Observable<HttpResponse<ISociete>>, isCreation: boolean): void {
    result.pipe(finalize(() => this.onSaveFinalize())).subscribe({
      next: res => this.onSaveSuccess(res.body, isCreation),
      error: () => this.onSaveError(),
    });
  }

  protected onSaveSuccess(societe: ISociete | null, isCreation: boolean): void {
    if (!societe) {
      return;
    }

    this.societe = societe;
    this.updateForm(societe);

    if (isCreation && societe.id !== null) {
      const editUrl = this.router.createUrlTree(['/societe', societe.id, 'edit']).toString();
      this.location.replaceState(editUrl);
    }

    this.loadContactsAssocies();
    this.loadAgencesAssociees();

    // ── Success banner ─────────────────────────────
    this.successMessage = isCreation ? 'Société créée avec succès.' : 'Société mise à jour avec succès.';

    if (this.successMessageTimeout) {
      clearTimeout(this.successMessageTimeout);
    }
    this.successMessageTimeout = setTimeout(() => {
      this.successMessage = null;
    }, 2500);
  }

  protected onSaveError(): void {
    // Api for inheritance.
  }

  protected onSaveFinalize(): void {
    this.isSaving = false;
  }

  protected updateForm(societe: ISociete): void {
    this.societe = societe;
    this.societeFormService.resetForm(this.editForm, societe);
  }
}
