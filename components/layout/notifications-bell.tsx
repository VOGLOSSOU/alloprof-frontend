"use client";

import { useRouter } from "next/navigation";
import { formatDistanceToNow, parseISO } from "date-fns";
import { fr } from "date-fns/locale";
import { BellIcon, CheckCheckIcon } from "lucide-react";
import { useUser } from "@/lib/auth";
import type { Notification, Role } from "@/lib/types";
import { useMarquerNotificationLue, useNotifications, useToutMarquerLu } from "@/hooks/use-espace";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { cn } from "@/lib/utils";

/** Page ouverte au clic (mêmes liens que les emails du backend, voir docs/03, section 1). */
export function lienNotification(notification: Notification, role: Role) {
  const data = notification.data ?? {};
  if (role === "ADMIN") {
    if (notification.type === "PLANNING_MODIFIE" && data.assignationId) return `/admin/assignations/${data.assignationId}?onglet=${data.seanceId ? "seances" : "planning"}`;
    if (notification.type === "SEANCE_BLOQUEE" && data.assignationId) return `/admin/assignations/${data.assignationId}?onglet=seances`;
    return data.demandeId ? `/admin/demandes/${data.demandeId}` : "/admin";
  }
  if (role === "PROFESSEUR" && data.seanceId && notification.type === "PLANNING_MODIFIE") return "/prof/calendrier";
  if (role === "PROFESSEUR") return notification.type === "PAIEMENT_RECU" ? "/prof/paiements" : "/prof/missions";
  if (notification.type === "SEANCE_VALIDEE") return "/client/calendrier";
  if (notification.type === "PAIEMENT_ENREGISTRE") return "/client/paiements";
  return data.demandeId ? `/client/demandes/${data.demandeId}` : "/client";
}

/** Cloche de l'en-tête : pastille du nombre de non lues, rafraîchie toutes les minutes. */
export function NotificationsBell() {
  const user = useUser();
  const router = useRouter();
  const query = useNotifications({ limit: 8 }, { refetchInterval: 60_000 });
  const marquer = useMarquerNotificationLue();
  const toutLire = useToutMarquerLu();
  const nonLues = query.data?.nonLues ?? 0;
  const notifications = query.data?.data ?? [];

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button
          variant="ghost"
          size="icon-lg"
          className="relative rounded-full"
          aria-label={nonLues ? `Notifications, ${nonLues} non lue(s)` : "Notifications"}
        >
          <BellIcon />
          {nonLues > 0 && (
            <span className="absolute top-1 right-1 flex min-w-4 items-center justify-center rounded-full bg-destructive px-1 text-[10px] leading-4 font-semibold text-white">
              {nonLues > 9 ? "9+" : nonLues}
            </span>
          )}
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-80 max-w-[calc(100vw-2rem)]">
        <div className="flex items-center justify-between gap-2 pr-1">
          <DropdownMenuLabel>Notifications</DropdownMenuLabel>
          {nonLues > 0 && (
            <Button variant="link" size="sm" className="h-auto px-1 text-xs" disabled={toutLire.isPending} onClick={() => toutLire.mutate()}>
              <CheckCheckIcon />
              Tout marquer comme lu
            </Button>
          )}
        </div>
        <DropdownMenuSeparator />
        {query.isError ? (
          <p className="px-2 py-6 text-center text-sm text-muted-foreground">Impossible de charger les notifications.</p>
        ) : notifications.length === 0 ? (
          <p className="px-2 py-6 text-center text-sm text-muted-foreground">
            {query.isPending ? "Chargement..." : "Aucune notification pour l'instant."}
          </p>
        ) : (
          <div className="max-h-96 overflow-y-auto">
            {notifications.map((notification) => (
              <DropdownMenuItem
                key={notification.id}
                className="flex flex-col items-start gap-0.5 py-2"
                onSelect={() => {
                  if (!notification.luLe) marquer.mutate(notification.id);
                  router.push(lienNotification(notification, user.role));
                }}
              >
                <span className={cn("flex w-full items-start gap-2 text-sm", !notification.luLe && "font-semibold")}>
                  {!notification.luLe && (
                    <>
                      <span className="mt-1.5 size-2 shrink-0 rounded-full bg-primary" aria-hidden="true" />
                      <span className="sr-only">Non lue : </span>
                    </>
                  )}
                  {notification.titre}
                </span>
                {notification.message && <span className="text-xs text-muted-foreground">{notification.message}</span>}
                <span className="text-[11px] text-muted-foreground">
                  {formatDistanceToNow(parseISO(notification.createdAt), { addSuffix: true, locale: fr })}
                </span>
              </DropdownMenuItem>
            ))}
          </div>
        )}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
