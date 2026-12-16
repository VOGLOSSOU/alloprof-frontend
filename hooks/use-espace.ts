// Données des espaces client et prof (séances, missions, paiements) et notifications.
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { api } from "@/lib/api";
import type {
  MissionProf,
  NotificationsPage,
  Paginated,
  Paiement,
  Seance,
  SeanceClient,
  SeanceProf,
  StatutAssignation,
} from "@/lib/types";

export interface Periode {
  annee: number;
  mois: number;
}

export const espaceKeys = {
  client: ["client"] as const,
  prof: ["prof"] as const,
  notifications: ["notifications"] as const,
};

// --- Client ---

export function useClientSeances(periode: Periode) {
  return useQuery({
    queryKey: [...espaceKeys.client, "seances", periode],
    queryFn: ({ signal }) => api.get<SeanceClient[]>("/client/seances", { ...periode }, signal),
    placeholderData: (previous) => previous,
  });
}

/** Séances du jour avec leur code : appeler cette route génère le code (une seule page s'en sert). */
export function useSeancesDuJour() {
  return useQuery({
    queryKey: [...espaceKeys.client, "aujourdhui"],
    queryFn: ({ signal }) =>
      api.get<(SeanceClient & { codeSecret: string })[]>("/client/seances/aujourdhui", undefined, signal),
    refetchOnWindowFocus: true,
    staleTime: 0,
  });
}

export function useClientPaiements(page: number) {
  return useQuery({
    queryKey: [...espaceKeys.client, "paiements", page],
    queryFn: ({ signal }) =>
      api.get<Paginated<Paiement & { assignation: SeanceClient["assignation"] }>>(
        "/client/paiements",
        { page, limit: 20 },
        signal,
      ),
    placeholderData: (previous) => previous,
  });
}

// --- Prof ---

export function useProfSeances(periode: Periode) {
  return useQuery({
    queryKey: [...espaceKeys.prof, "seances", periode],
    queryFn: ({ signal }) => api.get<SeanceProf[]>("/prof/seances", { ...periode }, signal),
    placeholderData: (previous) => previous,
  });
}

export function useProfMissions(statut?: StatutAssignation) {
  return useQuery({
    queryKey: [...espaceKeys.prof, "missions", statut ?? "en-cours"],
    queryFn: ({ signal }) => api.get<MissionProf[]>("/prof/assignations", { statut }, signal),
  });
}

export function useValiderSeance() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, code }: { id: number; code: string }) => api.post<Seance>(`/prof/seances/${id}/valider`, { code }),
    // La carte de la séance affiche elle-même l'erreur (essais restants, blocage...).
    meta: { silent: true },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: espaceKeys.prof });
      toast.success("Présence validée");
    },
    onError: () => queryClient.invalidateQueries({ queryKey: espaceKeys.prof }),
  });
}

export function useProfPaiements(page: number) {
  return useQuery({
    queryKey: [...espaceKeys.prof, "paiements", page],
    queryFn: ({ signal }) =>
      api.get<Paginated<Paiement>>("/prof/paiements", { page, limit: 20 }, signal),
    placeholderData: (previous) => previous,
  });
}

// --- Notifications (tous les rôles) ---

export function useNotifications(params: { page?: number; limit?: number; nonLues?: boolean }, options?: { refetchInterval?: number }) {
  return useQuery({
    queryKey: [...espaceKeys.notifications, params],
    queryFn: ({ signal }) =>
      api.get<NotificationsPage>(
        "/notifications",
        { page: params.page, limit: params.limit, nonLues: params.nonLues ? "true" : undefined },
        signal,
      ),
    refetchInterval: options?.refetchInterval,
    placeholderData: (previous) => previous,
  });
}

export function useMarquerNotificationLue() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id: number) => api.post(`/notifications/${id}/lire`),
    meta: { silent: true },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: espaceKeys.notifications }),
  });
}

export function useToutMarquerLu() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: () => api.post<{ marquees: number }>("/notifications/lire-tout"),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: espaceKeys.notifications }),
  });
}
