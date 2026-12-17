import {
  type CommunityEvent, type CommunityHead, type CommunityList, type CommunityPage, type Member, parseCommunitiesOf, parseCommunityList, parseCommunityPage,
  parseEvents, parseMembers, parsePolls, parseTopicPage, parseTopics, type Poll, type TopicPage, type TopicRow,
} from "@/domain/community";
import type { PersonHead } from "@/domain/person";
import type { PickedImage } from "@/domain/photos";

import { removeImages, uploadImage } from "./images";
import { call, page } from "./rpc";

interface Inside<T> { head: CommunityHead; total: number; items: T[] }
export interface CommunityDraft {
  name: string;
  description: string;
  category: string;
  city: string;
  photoUrl: string | null;
  entry: "open" | "moderated";
  content: "all" | "members";
  anonymous: boolean;
}

export const communitiesOf = (uid: string, n: number): Promise<CommunityList & { head: PersonHead }> => page(parseCommunitiesOf, "communities_of", { uid, page: n });
export const browseCommunities = (cat: string | null, q: string, n: number): Promise<CommunityList> => page(parseCommunityList, "browse_communities", { cat, q, page: n });
export const communityPage = (cid: number): Promise<CommunityPage> => page(parseCommunityPage, "community_page", { cid });
export const communityMembers = (cid: number, st: "active" | "pending" | "banned", n: number): Promise<Inside<Member>> => page(parseMembers, "community_members_page", { cid, st, page: n });
export const topicsOf = (cid: number, n: number): Promise<Inside<TopicRow>> => page(parseTopics, "topics_of", { cid, page: n });
export const topicPage = (tid: number, n: number): Promise<TopicPage> => page(parseTopicPage, "topic_page", { tid, page: n });
export const pollsOf = (cid: number): Promise<Inside<Poll>> => page(parsePolls, "polls_of", { cid });
export const eventsOf = (cid: number): Promise<Inside<CommunityEvent>> => page(parseEvents, "events_of", { cid });

/** Cria (cid null) ou edita. Foto nova sobe antes; a trocada sai do Storage depois. */
export async function saveCommunity(me: string, cid: number | null, draft: CommunityDraft, image: PickedImage | null): Promise<number> {
  const photo = image ? await uploadImage("photos", me, image) : draft.photoUrl;
  const data = { name: draft.name, description: draft.description, category: draft.category, city: draft.city, photo_url: photo, entry: draft.entry, content: draft.content, anonymous: draft.anonymous };
  try {
    const id = Number(await call("save_community", { cid, data }));
    if (image && draft.photoUrl) await removeImages([draft.photoUrl]);
    return id;
  } catch (error) {
    if (image) await removeImages([photo]);
    throw error;
  }
}

export async function deleteCommunity(cid: number, photo: string | null): Promise<void> {
  await call("delete_community", { cid });
  await removeImages([photo]);
}
export async function setRelated(cid: number, ids: readonly number[]): Promise<void> {
  await call("set_related", { cid, ids });
}
export async function joinCommunity(cid: number): Promise<"active" | "pending"> {
  return (await call("join_community", { cid })) === "pending" ? "pending" : "active";
}
export async function leaveCommunity(cid: number): Promise<void> {
  await call("leave_community", { cid });
}
export type MemberAction = "approve" | "reject" | "kick" | "unban" | "promote" | "demote" | "transfer";
export async function manageMember(cid: number, uid: string, act: MemberAction): Promise<void> {
  await call("manage_member", { cid, uid, act });
}
export async function createTopic(cid: number, title: string, body: string, anon: boolean): Promise<number> {
  return Number(await call("create_topic", { cid, topic_title: title, topic_body: body, anon }));
}
export async function replyTopic(tid: number, words: string, anon: boolean): Promise<void> {
  await call("reply_topic", { tid, words, anon });
}
export async function manageTopic(tid: number, act: "pin" | "unpin" | "lock" | "unlock" | "delete"): Promise<void> {
  await call("manage_topic", { tid, act });
}
export async function deleteReply(rid: number): Promise<void> {
  await call("delete_reply", { rid });
}
export async function kickAuthor(kind: "topic" | "reply", ref: number): Promise<void> {
  await call("kick_author", { kind, ref });
}
export async function createPoll(cid: number, question: string, labels: readonly string[], closes: Date | null): Promise<void> {
  await call("create_poll", { cid, poll_question: question, labels, closes: closes?.toISOString() ?? null });
}
export async function votePoll(pid: number, choice: number): Promise<void> {
  await call("vote_poll", { pid, choice });
}
export async function deletePoll(pid: number): Promise<void> {
  await call("delete_poll", { pid });
}
export async function createEvent(cid: number, e: { title: string; at: Date; place: string; body: string }): Promise<void> {
  await call("create_event", { cid, event_title: e.title, event_at: e.at.toISOString(), event_place: e.place, event_body: e.body });
}
export async function deleteEvent(eid: number): Promise<void> {
  await call("delete_event", { eid });
}
