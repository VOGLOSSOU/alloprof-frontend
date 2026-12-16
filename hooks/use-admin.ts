import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { api } from "@/lib/api";
import type {
  AssignationComplete,
  AssignationListe,
  ClientDetail,
  ClientListe,
  Disponibilite,
  ModePaiement,
  Niveau,
  PaiementAdmin,
  Paiement,
  ProfesseurDetail,
  ProfesseurListe,
  Recap,
  SeanceAdmin,
  SensPaiement,
  Specialite,
  StatutAssignation,
  StatutCompte,
  StatutPaiement,
  StatutSeance,
  Ville,
  DemandeAdmin,
  DemandeAdminDetail,
  Invitation,
  JourSemaine,
  Paginated,
  ProfesseurCompatible,
  Sexe,
  StatutDemande,
  UniteTarif,
  User,
} from "@/lib/types";

export const adminKeys = {
  demandes: ["admin", "demandes"] as const,
  demandesListe: (params: { statut?: StatutDemande; villeId?: number; page?: number; limit?: number }) =>
    [...adminKeys.demandes, "list", params] as const,
  demande: (id: number) => [...adminKeys.demandes, "detail", id] as const,
  compatibles: (id: number) => [...adminKeys.demandes, "compatibles", id] as const,
  professeurs: ["admin", "professeurs"] as const,
  assignations: ["admin", "assignations"] as const,
  assignation: (id: number) => [...adminKeys.assignations, "detail", id] as const,
  seances: ["admin", "seances"] as const,
  paiements: ["admin", "paiements"] as const,
  clients: ["admin", "clients"] as const,
  referentiels: ["admin", "referentiels"] as const,
};

/** Après une action sur une assignation : tout ce qui en dépend est rafraîchi. */
function invaliderAssignation(queryClient: ReturnType<typeof useQueryClient>) {
  for (const key of [adminKeys.assignations, adminKeys.seances, adminKeys.paiements, adminKeys.demandes, adminKeys.professeurs]) {
    queryClient.invalidateQueries({ queryKey: key });
  }
}

const valide = (id: number) => Number.isInteger(id) && id > 0;

// --- Demandes ---

export function useAdminDemandes(params: { statut?: StatutDemande; villeId?: number; page?: number; limit?: number }) {
  return useQuery({
    queryKey: adminKeys.demandesListe(params),
    queryFn: ({ signal }) => api.get<Paginated<DemandeAdmin>>("/admin/demandes", params, signal),
    placeholderData: (previous) => previous,
  });
}

export function useAdminDemande(id: number) {
  return useQuery({
    queryKey: adminKeys.demande(id),
    queryFn: ({ signal }) => api.get<DemandeAdminDetail>(`/admin/demandes/${id}`, undefined, signal),
    enabled: valide(id),
  });
}

export function useProfesseursCompatibles(id: number, enabled = true) {
  return useQuery({
    queryKey: adminKeys.compatibles(id),
    queryFn: ({ signal }) =>
      api.get<ProfesseurCompatible[]>(`/admin/demandes/${id}/professeurs-compatibles`, undefined, signal),
    enabled: enabled && valide(id),
  });
}

/** Demandes qu'on peut encore assigner : EN_ATTENTE et EN_RECHERCHE (le filtre de l'API ne prend qu'un statut). */
export function useDemandesAssignables() {
  return useQuery({
    queryKey: [...adminKeys.demandes, "assignables"],
    queryFn: async ({ signal }) => {
      const [attente, recherche] = await Promise.all(
        (["EN_ATTENTE", "EN_RECHERCHE"] as const).map((statut) =>
          api.get<Paginated<DemandeAdmin>>("/admin/demandes", { statut, limit: 100 }, signal),
        ),
      );
      return [...recherche.data, ...attente.data].sort((a, b) => b.createdAt.localeCompare(a.createdAt));
    },
  });
}

export function useModifierDemande(id: number) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (body: { statut?: "EN_ATTENTE" | "EN_RECHERCHE" | "REJETEE"; noteAdmin?: string | null }) =>
      api.patch(`/admin/demandes/${id}`, body),
    onSuccess: (_data, body) => {
      queryClient.invalidateQueries({ queryKey: adminKeys.demandes });
      toast.success(body.statut ? "Statut mis à jour, le client est prévenu" : "Note enregistrée");
    },
  });
}

// --- Professeurs ---

export interface NouveauProfesseur {
  nom: string;
  prenom: string;
  email: string;
  telephone: string;
  sexe: Sexe | null;
  bio?: string;
  specialiteIds: number[];
  villeIds: number[];
  niveauIds: number[];
}

/** POST /admin/professeurs : `professeur` est un User (rôle PROFESSEUR). */
export interface ProfesseurCree {
  professeur: User;
  invitation: Invitation;
}

export function useCreerProfesseur() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (body: NouveauProfesseur) => api.post<ProfesseurCree>("/admin/professeurs", body),
    // Le formulaire affiche lui-même les erreurs de champ (email ou téléphone déjà utilisé...).
    meta: { silent: true },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: adminKeys.professeurs });
      queryClient.invalidateQueries({ queryKey: adminKeys.demandes });
    },
  });
}

// --- Assignations ---

export interface NouvelleAssignation {
  demandeId: number;
  professeurId: number;
  dateDebut: string;
  dateFin: string | null;
  uniteTarif: UniteTarif;
  tarifClient: number;
  tarifProf: number;
  creneaux: { jourSemaine: JourSemaine; heureDebut: string; heureFin: string }[];
}

export function useCreerAssignation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (body: NouvelleAssignation) => api.post<AssignationComplete>("/admin/assignations", body),
    // Les conflits horaires s'affichent près de l'éditeur de créneaux.
    meta: { silent: true },
    onSuccess: (assignation) => {
      queryClient.setQueryData(adminKeys.assignation(assignation.id), assignation);
      queryClient.invalidateQueries({ queryKey: adminKeys.demandes });
      queryClient.invalidateQueries({ queryKey: adminKeys.assignations });
      toast.success("Assignation créée : le client et le professeur sont prévenus");
    },
  });
}

export function useAdminAssignation(id: number) {
  return useQuery({
    queryKey: adminKeys.assignation(id),
    queryFn: ({ signal }) => api.get<AssignationComplete>(`/admin/assignations/${id}`, undefined, signal),
    enabled: valide(id),
  });
}

export function useAdminAssignations(params: {
  statut?: StatutAssignation;
  professeurId?: number;
  demandeId?: number;
  page?: number;
  limit?: number;
}) {
  return useQuery({
    queryKey: [...adminKeys.assignations, "list", params],
    queryFn: ({ signal }) => api.get<Paginated<AssignationListe>>("/admin/assignations", params, signal),
    placeholderData: (previous) => previous,
  });
}

export function useChangerStatutAssignation(id: number) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (body: { statut: StatutAssignation; relancerDemande?: boolean }) =>
      api.patch<AssignationComplete>(`/admin/assignations/${id}/statut`, body),
    onSuccess: (_data, body) => {
      invaliderAssignation(queryClient);
      const messages: Record<StatutAssignation, string> = {
        ACTIVE: "Cours repris : les séances à venir sont rétablies",
        SUSPENDUE: "Cours suspendus : les séances à venir sont annulées",
        TERMINEE: "Assignation terminée",
      };
      toast.success(messages[body.statut]);
    },
  });
}

export function useModifierAssignation(id: number) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (body: { dateFin?: string | null; uniteTarif?: UniteTarif; tarifClient?: number; tarifProf?: number }) =>
      api.patch<AssignationComplete>(`/admin/assignations/${id}`, body),
    onSuccess: () => {
      invaliderAssignation(queryClient);
      toast.success("Assignation mise à jour");
    },
  });
}

export function useRemplacerCreneaux(id: number) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (creneaux: { jourSemaine: JourSemaine; heureDebut: string; heureFin: string }[]) =>
      api.put<AssignationComplete>(`/admin/assignations/${id}/creneaux`, { creneaux }),
    // Le conflit horaire s'affiche sous l'éditeur.
    meta: { silent: true },
    onSuccess: () => {
      invaliderAssignation(queryClient);
      toast.success("Planning modifié : le client et le professeur sont prévenus");
    },
  });
}

export function useGenererSeances(id: number) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (periode: { annee: number; mois: number }) =>
      api.post<{ seancesPlanifiees: number }>(`/admin/assignations/${id}/seances`, periode),
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: adminKeys.seances });
      toast.success(`${data.seancesPlanifiees} séance(s) planifiée(s)`);
    },
  });
}

export function useRecap(id: number, periode: { annee: number; mois: number }) {
  return useQuery({
    queryKey: [...adminKeys.paiements, "recap", id, periode],
    queryFn: ({ signal }) => api.get<Recap>(`/admin/assignations/${id}/recap`, periode, signal),
    enabled: valide(id),
    placeholderData: (previous) => previous,
  });
}

// --- Séances ---

export function useAdminSeances(params: { annee: number; mois: number; assignationId?: number }) {
  return useQuery({
    queryKey: [...adminKeys.seances, params],
    queryFn: ({ signal }) => api.get<SeanceAdmin[]>("/admin/seances", params, signal),
    placeholderData: (previous) => previous,
  });
}

export function useCorrigerSeance() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, ...body }: { id: number; statut?: StatutSeance; motifAnnulation?: string; debloquer?: boolean }) =>
      api.patch(`/admin/seances/${id}`, body),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: adminKeys.seances });
      queryClient.invalidateQueries({ queryKey: adminKeys.paiements });
      toast.success("Séance mise à jour");
    },
  });
}

// --- Paiements ---

export interface PaiementSaisi {
  assignationId: number;
  sens: SensPaiement;
  annee: number;
  mois: number;
  montant: number;
  statut: StatutPaiement;
  mode: ModePaiement | null;
  reference: string | null;
  commentaire: string | null;
}

export function useAdminPaiements(params: {
  assignationId?: number;
  sens?: SensPaiement;
  statut?: StatutPaiement;
  annee?: number;
  mois?: number;
  page?: number;
  limit?: number;
}) {
  return useQuery({
    queryKey: [...adminKeys.paiements, "list", params],
    queryFn: ({ signal }) => api.get<Paginated<PaiementAdmin>>("/admin/paiements", params, signal),
    placeholderData: (previous) => previous,
  });
}

export function useEnregistrerPaiement() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (body: PaiementSaisi) => api.post<Paiement>("/admin/paiements", body),
    onSuccess: (paiement) => {
      invaliderAssignation(queryClient);
      toast.success(paiement.statut === "PAYE" ? "Paiement enregistré : la personne concernée est prévenue" : "Paiement en attente enregistré");
    },
  });
}

export function useModifierPaiement() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, ...body }: { id: number } & Partial<Omit<PaiementSaisi, "assignationId" | "sens" | "annee" | "mois">>) =>
      api.patch<Paiement>(`/admin/paiements/${id}`, body),
    onSuccess: () => {
      invaliderAssignation(queryClient);
      toast.success("Paiement mis à jour");
    },
  });
}

export function useSupprimerPaiement() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id: number) => api.delete(`/admin/paiements/${id}`),
    onSuccess: () => {
      invaliderAssignation(queryClient);
      toast.success("Paiement supprimé");
    },
  });
}

// --- Professeurs (liste, fiche) ---

export interface FiltresProfesseurs {
  q?: string;
  disponibilite?: Disponibilite;
  sexe?: Sexe;
  villeId?: number;
  specialiteId?: number;
  niveauId?: number;
  page?: number;
  limit?: number;
}

export function useAdminProfesseurs(params: FiltresProfesseurs) {
  return useQuery({
    queryKey: [...adminKeys.professeurs, "list", params],
    queryFn: ({ signal }) => api.get<Paginated<ProfesseurListe>>("/admin/professeurs", { ...params }, signal),
    placeholderData: (previous) => previous,
  });
}

export function useAdminProfesseur(id: number) {
  return useQuery({
    queryKey: [...adminKeys.professeurs, "detail", id],
    queryFn: ({ signal }) => api.get<ProfesseurDetail>(`/admin/professeurs/${id}`, undefined, signal),
    enabled: valide(id),
  });
}

export function useModifierProfesseur(id: number) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (body: Omit<Partial<NouveauProfesseur>, "bio"> & { disponibilite?: Disponibilite; bio?: string | null }) =>
      api.patch<User>(`/admin/professeurs/${id}`, body),
    // Les erreurs de champ (email déjà pris...) s'affichent sur le formulaire.
    meta: { silent: true },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: adminKeys.professeurs });
      toast.success("Fiche du professeur enregistrée");
    },
  });
}

export function useNouvelleInvitation(id: number) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: () => api.post<{ invitation: Invitation }>(`/admin/professeurs/${id}/invitation`),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: adminKeys.professeurs }),
  });
}

export function useChangerStatutCompte() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, statut }: { id: number; statut: StatutCompte }) =>
      api.patch<User>(`/admin/users/${id}/statut`, { statut }),
    onSuccess: (_data, { statut }) => {
      queryClient.invalidateQueries({ queryKey: adminKeys.professeurs });
      queryClient.invalidateQueries({ queryKey: adminKeys.clients });
      toast.success(statut === "SUSPENDU" ? "Compte suspendu : la personne ne peut plus se connecter" : "Compte réactivé");
    },
  });
}

// --- Clients ---

export function useAdminClients(params: { q?: string; page?: number; limit?: number }) {
  return useQuery({
    queryKey: [...adminKeys.clients, "list", params],
    queryFn: ({ signal }) => api.get<Paginated<ClientListe>>("/admin/clients", params, signal),
    placeholderData: (previous) => previous,
  });
}

export function useAdminClient(id: number) {
  return useQuery({
    queryKey: [...adminKeys.clients, "detail", id],
    queryFn: ({ signal }) => api.get<ClientDetail>(`/admin/clients/${id}`, undefined, signal),
    enabled: valide(id),
  });
}

// --- Référentiels (y compris les éléments désactivés) ---

export type TypeReferentiel = "villes" | "specialites" | "niveaux";
type ElementReferentiel = { villes: Ville; specialites: Specialite; niveaux: Niveau };

export function useAdminReferentiel<T extends TypeReferentiel>(type: T) {
  return useQuery({
    queryKey: [...adminKeys.referentiels, type],
    queryFn: ({ signal }) => api.get<ElementReferentiel[T][]>(`/admin/${type}`, undefined, signal),
  });
}

export function useEnregistrerReferentiel(type: TypeReferentiel) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, ...body }: { id?: number; nom?: string; libelle?: string; ordre?: number; estActive?: boolean }) =>
      id ? api.patch(`/admin/${type}/${id}`, body) : api.post(`/admin/${type}`, body),
    onSuccess: (_data, variables) => {
      queryClient.invalidateQueries({ queryKey: adminKeys.referentiels });
      // Les formulaires publics (demande, filtres) lisent /referentiels.
      queryClient.invalidateQueries({ queryKey: ["referentiels"] });
      toast.success(variables.id ? "Modification enregistrée" : "Élément ajouté");
    },
  });
}
