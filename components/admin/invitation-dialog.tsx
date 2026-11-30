"use client";

import { CopyIcon, LinkIcon, MailCheckIcon, MessageCircleIcon } from "lucide-react";
import { toast } from "sonner";
import { formatDateHeure, waLink } from "@/lib/format";
import type { Invitation } from "@/lib/types";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";

async function copier(texte: string, quoi: string) {
  try {
    await navigator.clipboard.writeText(texte);
    toast.success(`${quoi} copié`);
  } catch {
    toast.error("Copie impossible : sélectionnez le texte et copiez-le à la main");
  }
}

/**
 * Lien d'activation d'un prof. Il part par email, et l'admin peut aussi transmettre
 * le message (qui contient le lien) par WhatsApp. Sert à la création et à la régénération.
 */
export function InvitationDialog({
  invitation,
  prof,
  open,
  onClose,
  closeLabel = "Terminé",
}: {
  invitation: Invitation | null;
  prof: { prenom: string; nom: string; telephone: string; email: string } | null;
  open: boolean;
  onClose: () => void;
  closeLabel?: string;
}) {
  if (!invitation || !prof) return null;

  return (
    <Dialog open={open} onOpenChange={(value) => !value && onClose()}>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>Invitation créée</DialogTitle>
          <DialogDescription>
            Pour {prof.prenom} {prof.nom}. Lien valable jusqu&apos;au {formatDateHeure(invitation.expireLe)}.
          </DialogDescription>
        </DialogHeader>

        {invitation.emailEnvoye ? (
          <Alert>
            <MailCheckIcon />
            <AlertDescription>
              Une invitation a été envoyée par email à {prof.email}. Vous pouvez aussi lui envoyer ce message
              sur WhatsApp, plus sûr d&apos;être lu rapidement.
            </AlertDescription>
          </Alert>
        ) : (
          <Alert>
            <MessageCircleIcon />
            <AlertDescription>
              L&apos;email n&apos;a pas pu partir : envoyez ce message au professeur sur WhatsApp.
            </AlertDescription>
          </Alert>
        )}

        <div className="grid gap-1.5">
          <Label htmlFor="invitation-message">Message à envoyer</Label>
          <Textarea
            id="invitation-message"
            readOnly
            rows={5}
            value={invitation.message}
            onFocus={(event) => event.currentTarget.select()}
            className="text-sm"
          />
        </div>

        <div className="grid gap-2 sm:grid-cols-2">
          <Button asChild className="h-10 sm:col-span-2">
            <a href={waLink(prof.telephone, invitation.message)} target="_blank" rel="noopener noreferrer">
              <MessageCircleIcon />
              Envoyer sur WhatsApp
            </a>
          </Button>
          <Button variant="outline" className="h-10" onClick={() => copier(invitation.message, "Message")}>
            <CopyIcon />
            Copier le message
          </Button>
          <Button variant="outline" className="h-10" onClick={() => copier(invitation.lien, "Lien")}>
            <LinkIcon />
            Copier le lien
          </Button>
        </div>

        <DialogFooter>
          <Button variant="secondary" onClick={onClose}>
            {closeLabel}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
