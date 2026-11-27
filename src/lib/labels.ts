// Felületi címkék egy helyen – később innen bővíthető más nyelvre.
import type { TalkType, ConferenceStatus, TopicStatus, RegistrationStatus, MaterialKind } from "@prisma/client";

export const talkTypeLabel: Record<TalkType, string> = {
  TALK: "Előadás",
  KEYNOTE: "Nyitóelőadás",
  WORKSHOP: "Workshop",
  PANEL: "Kerekasztal",
  BREAK: "Szünet",
  OTHER: "Egyéb",
};
export const conferenceStatusLabel: Record<ConferenceStatus, string> = {
  DRAFT: "Piszkozat",
  PUBLISHED: "Közzétéve",
  ARCHIVED: "Archivált",
};
export const topicStatusLabel: Record<TopicStatus, string> = {
  PENDING: "Jóváhagyásra vár",
  APPROVED: "Jóváhagyva",
  REJECTED: "Elutasítva",
};
export const registrationStatusLabel: Record<RegistrationStatus, string> = {
  REGISTERED: "Jelentkezett",
  CANCELLED: "Lemondta",
};
export const materialKindLabel: Record<MaterialKind, string> = {
  FILE: "Fájl",
  VIDEO_LINK: "Videó",
  LINK: "Link",
  TEXT: "Szöveg",
};
