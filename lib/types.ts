// Types des objets renvoyés par l'API (voir docs/02-API.md, sections 2 et 3).

export type Role = "ADMIN" | "CLIENT" | "PROFESSEUR";
export type StatutCompte = "ACTIF" | "SUSPENDU";
export type Disponibilite = "DISPONIBLE" | "INDISPONIBLE";
export type TypeBeneficiaire = "ENFANT" | "SOI_MEME";
export type JourSouhaite =
  | "LUNDI"
  | "MARDI"
  | "MERCREDI"
  | "JEUDI"
  | "VENDREDI"
  | "SAMEDI"
  | "DIMANCHE";
export type PlageHoraire = "MATIN" | "APRES_MIDI" | "SOIR";
export type SexeProfSouhaite = "HOMME" | "FEMME" | "INDIFFERENT";
export type LieuCours = "DOMICILE" | "EN_LIGNE" | "INDIFFERENT";
export type Sexe = "HOMME" | "FEMME";
export type StatutDemande = "EN_ATTENTE" | "EN_RECHERCHE" | "ASSIGNEE" | "ANNULEE" | "REJETEE";
export type StatutAssignation = "ACTIVE" | "SUSPENDUE" | "TERMINEE";
export type UniteTarif = "SEANCE" | "HEURE" | "MOIS";
export type StatutSeance = "PREVUE" | "EFFECTUEE" | "MANQUEE" | "ANNULEE";
export type SensPaiement = "CLIENT_VERS_ADMIN" | "ADMIN_VERS_PROF";
export type ModePaiement = "MOBILE_MONEY" | "ESPECES" | "VIREMENT";
export type StatutPaiement = "EN_ATTENTE" | "PAYE";
/** 1 = lundi ... 7 = dimanche (ISO) */
export type JourSemaine = 1 | 2 | 3 | 4 | 5 | 6 | 7;
export type TypeNotification =
  | "NOUVELLE_DEMANDE"
  | "DEMANDE_ANNULEE"
  | "SEANCE_BLOQUEE"
  | "DEMANDE_STATUT"
  | "SEANCE_VALIDEE"
  | "PAIEMENT_ENREGISTRE"
  | "PAIEMENT_RECU"
  | "NOUVELLE_ASSIGNATION"
  | "ASSIGNATION_STATUT"
  | "PLANNING_MODIFIE";

/** Montant décimal : chaîne en lecture ("5000.00"), parfois nombre. Toujours passer par Number(). */
export type Montant = string | number;

export interface UserPublic {
  id: number;
  nom: string;
  prenom: string;
  email: string;
  /** null = email pas encore confirmé (un client ne peut pas envoyer de demande) */
  emailVerifieLe: string | null;
  telephone: string;
  statut: StatutCompte;
}

export interface User extends UserPublic {
  role: Role;
  mustChangePassword: boolean;
  passwordChangedAt: string | null;
  createdAt: string;
  updatedAt: string;
  client: Client | null;
  professeur: ProfesseurAvecReferentiels | null;
}

export interface Client {
  userId: number;
  adresse: string | null;
  user?: UserPublic;
}

export interface Professeur {
  userId: number;
  bio: string | null;
  sexe: Sexe | null;
  disponibilite: Disponibilite;
  user?: UserPublic;
}

export interface ProfesseurAvecReferentiels extends Professeur {
  specialites: Specialite[];
  villes: Ville[];
  niveaux: Niveau[];
}

export interface Ville {
  id: number;
  nom: string;
  estActive: boolean;
}

export interface Specialite {
  id: number;
  libelle: string;
  estActive: boolean;
}

export interface Niveau {
  id: number;
  libelle: string;
  ordre: number;
  estActive: boolean;
}

export interface Referentiels {
  villes: Ville[];
  specialites: Specialite[];
  niveaux: Niveau[];
}

export interface Demande {
  devise: "EUR" | "XOF" | null;
  id: number;
  clientId: number;
  villeId: number;
  niveauId: number;
  quartier: string | null;
  typeBeneficiaire: TypeBeneficiaire;
  description: string;
  /** Absent pour le prof */
  budget?: Montant | null;
  joursSouhaites: JourSouhaite[] | null;
  /** null = pas de préférence */
  plagesHoraires: PlageHoraire[] | null;
  /** 1 à 7, null = pas de préférence */
  seancesParSemaine: number | null;
  /** 30 à 480, null = pas de préférence */
  dureeSeanceMinutes: number | null;
  /** Absent pour le prof */
  sexeProfSouhaite?: SexeProfSouhaite;
  lieuCours: LieuCours;
  caracteristiquesProf: string | null;
  statut: StatutDemande;
  /** Admin uniquement */
  traiteePar?: number | null;
  /** Admin uniquement (note interne) */
  noteAdmin?: string | null;
  createdAt: string;
  updatedAt: string;
  ville: Ville;
  niveau: Niveau;
  specialites: Specialite[];
  client?: Client & { user: UserPublic };
}

export interface Creneau {
  id: number;
  assignationId: number;
  jourSemaine: JourSemaine;
  heureDebut: string;
  heureFin: string;
}

export interface Assignation {
  devise: "EUR" | "XOF" | null;
  id: number;
  demandeId: number;
  professeurId: number;
  dateDebut: string;
  dateFin: string | null;
  uniteTarif: UniteTarif;
  /** Jamais envoyé au prof */
  tarifClient?: Montant;
  /** Jamais envoyé au client */
  tarifProf?: Montant;
  statut: StatutAssignation;
  createdAt: string;
  updatedAt: string;
  demande?: Demande;
  professeur?: Professeur & { user: UserPublic };
  creneaux?: Creneau[];
}

export interface Seance {
  id: number;
  assignationId: number;
  dateSeance: string;
  heureDebut: string;
  heureFin: string;
  /** Non null = le client a déjà affiché le code */
  codeGenereLe: string | null;
  /** 5 = validation bloquée */
  tentativesEchouees: number;
  statut: StatutSeance;
  dateValidation: string | null;
  motifAnnulation: string | null;
  createdAt: string;
  updatedAt: string;
  /** Uniquement dans GET /client/seances/aujourdhui */
  codeSecret?: string;
  assignation?: Partial<Assignation>;
}

export interface Paiement {
  devise: "EUR" | "XOF" | null;
  id: number;
  assignationId: number;
  sens: SensPaiement;
  mois: number;
  annee: number;
  montant: Montant;
  mode: ModePaiement | null;
  reference: string | null;
  statut: StatutPaiement;
  commentaire: string | null;
  datePaiement: string | null;
  createdAt: string;
  updatedAt: string;
  assignation?: Partial<Assignation>;
}

export interface Notification {
  id: number;
  userId: number;
  type: TypeNotification;
  titre: string;
  message: string | null;
  data: {
    demandeId?: number;
    assignationId?: number;
    seanceId?: number;
    paiementId?: number;
    statut?: string;
  } | null;
  /** null = non lue */
  luLe: string | null;
  createdAt: string;
}

export interface MontantsRecap {
  du: number;
  paye: number;
  enAttente: number;
  reste: number;
}

export interface Recap {
  devise: "EUR" | "XOF" | null;
  periode: { annee: number; mois: number };
  uniteTarif: UniteTarif;
  seances: {
    prevues: number;
    effectuees: number;
    manquees: number;
    annulees: number;
    heuresEffectuees: number;
  };
  /** Mois terminé et plus aucune séance PREVUE : le prof peut être payé */
  moisComplet: boolean;
  client: MontantsRecap;
  prof: MontantsRecap;
  marge: number;
}

// --- Vues admin ---

/** Demande vue par l'admin : toujours avec son client. */
export type DemandeAdmin = Demande & { client: Client & { user: UserPublic } };

/** Assignation avec son prof et ses créneaux, telle qu'imbriquée dans une demande. */
export type AssignationAvecProf = Assignation & {
  professeur: Professeur & { user: UserPublic };
  creneaux: Creneau[];
};

/** GET /admin/demandes/:id */
export type DemandeAdminDetail = DemandeAdmin & {
  admin: UserPublic | null;
  assignations: AssignationAvecProf[];
};

/** GET /admin/demandes/:id/professeurs-compatibles */
export type ProfesseurCompatible = Professeur & {
  user: UserPublic;
  villes: Ville[];
  niveaux: Niveau[];
  /** Uniquement les matières de la demande que le prof couvre */
  specialites: Specialite[];
  specialitesCouvertes: number;
  couvreTout: boolean;
  assignationsActives: number;
  /** null : pas de préférence du client ; false : sexe du prof non renseigné */
  sexeCorrespond: boolean | null;
};

/** Assignation complète (création, détail admin). */
export type AssignationComplete = Assignation & {
  demande: DemandeAdmin;
  professeur: Professeur & { user: UserPublic };
  creneaux: Creneau[];
  paiements?: Paiement[];
};

/** Lien d'activation d'un prof : envoyé par email, et transmissible par WhatsApp via `message`. */
export interface Invitation {
  lien: string;
  expireLe: string;
  /** Texte prêt à coller dans WhatsApp, lien compris */
  message: string;
  /** L'invitation est aussi partie par email au prof */
  emailEnvoye: boolean;
}

// --- Vues espace client / prof ---

/** Séance vue par le client : avec son prof (le code n'est présent que dans /client/seances/aujourdhui). */
export type SeanceClient = Seance & {
  assignation: Pick<Assignation, "id" | "statut" | "demandeId" | "professeurId"> & {
    professeur: Professeur & { user: UserPublic };
  };
};

/** Demande vue par le prof : sans budget, ni note admin, ni sexe souhaité, avec le client. */
export type DemandeProf = Omit<Demande, "budget" | "noteAdmin" | "traiteePar" | "sexeProfSouhaite"> & {
  client: Client & { user: UserPublic };
};

/** Séance vue par le prof : avec la demande et le client. */
export type SeanceProf = Seance & {
  assignation: Pick<Assignation, "id" | "statut" | "demandeId"> & { demande: DemandeProf };
};

/** Mission du prof (GET /prof/assignations) : sans le tarif client. */
export type MissionProf = Pick<
  Assignation,
  "id" | "demandeId" | "statut" | "dateDebut" | "dateFin" | "devise" | "uniteTarif" | "tarifProf"
> & { demande: DemandeProf; creneaux: Creneau[] };

export type NotificationsPage = Paginated<Notification> & { nonLues: number };

// --- Vues admin (suite) ---

export type AssignationListe = Assignation & {
  demande: DemandeAdmin;
  professeur: Professeur & { user: UserPublic };
};

export type SeanceAdmin = Seance & {
  assignation: Pick<Assignation, "id" | "statut" | "demandeId" | "professeurId"> & {
    professeur: Professeur & { user: UserPublic };
  };
};

export type PaiementAdmin = Paiement & {
  assignation: Pick<Assignation, "id" | "demandeId" | "professeurId" | "devise" | "uniteTarif" | "tarifClient" | "tarifProf"> & {
    professeur: Professeur & { user: UserPublic };
    demande: { id: number; client: Client & { user: UserPublic } };
  };
};

/** Prof dans la liste admin : compteActive = 0 tant que l'invitation n'est pas utilisée. */
export type ProfesseurListe = ProfesseurAvecReferentiels & {
  user: UserPublic & { compteActive: 0 | 1 };
};

export type ProfesseurDetail = ProfesseurListe & {
  assignations: (Assignation & { demande: DemandeAdmin; creneaux: Creneau[] })[];
};

export type ClientListe = UserPublic & { createdAt: string; client: Client };

export type ClientDetail = ClientListe & { client: Client & { demandes: Demande[] } };

export interface Paginated<T> {
  data: T[];
  total: number;
  page: number;
  limit: number;
}

export interface AuthResponse {
  token: string;
  user: User;
}
