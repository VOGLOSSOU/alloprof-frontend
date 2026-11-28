import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { api } from "@/lib/api";
import type {
  AssignationComplete,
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
};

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
