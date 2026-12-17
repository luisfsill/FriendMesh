import { type HomePage, type MyDetails, parseHomePage, parseMyDetails, parsePeoplePage, parseProfilePage, parseRatings, parseSearch, type PeoplePage, type ProfilePage, type Ratings, type SearchResults } from "@/domain/pages";
import { list, row, texts } from "@/domain/parse";
import { parsePeople, parsePerson, type Person } from "@/domain/person";
import type { Visibility } from "@/domain/profile-fields";

import { call, page } from "./rpc";

export const homePage = (): Promise<HomePage> => page(parseHomePage, "home_page");
export const profilePage = (uid: string): Promise<ProfilePage> => page(parseProfilePage, "profile_page", { uid });
export const friendsOf = (uid: string, n: number): Promise<PeoplePage> => page(parsePeoplePage, "friends_of", { uid, page: n });
export const fansOf = (uid: string): Promise<PeoplePage> => page(parsePeoplePage, "fans_of", { uid });
export const searchAll = async (q: string): Promise<SearchResults> => parseSearch(await call("search_all", { q }));

export async function visitProfile(uid: string): Promise<void> {
  await call("visit_profile", { uid });
}

export async function setFan(uid: string, on: boolean): Promise<void> {
  await call("set_fan", { uid, on_fan: on });
}

export async function rateFriend(uid: string, vote: { trusty: number; cool: number; sexy: number }): Promise<Ratings> {
  return parseRatings(await call("rate_friend", { uid, n_trusty: vote.trusty, n_cool: vote.cool, n_sexy: vote.sexy }));
}

export async function setFriendGroups(uid: string, groups: readonly string[]): Promise<void> {
  await call("set_friend_groups", { uid, groups });
}

/** Grupos de cada amigo: {id: ["escola", ...]}. */
export async function myFriendGroups(): Promise<Record<string, string[]>> {
  const raw = row(await call("my_friend_groups"));
  return Object.fromEntries(Object.entries(raw).map(([id, v]) => [id, list(v, (g) => (typeof g === "string" ? g : null))]));
}

/** true: os dois se marcaram. */
export async function setCrush(uid: string, on: boolean): Promise<boolean> {
  return (await call("set_crush", { uid, on_crush: on })) === true;
}

export async function myCrushes(): Promise<(Person & { mutual: boolean })[]> {
  return list(await call("my_crushes"), (v) => {
    const person = parsePerson(v);
    return person && { ...person, mutual: row(v).mutual === true };
  });
}

export const myDetails = async (): Promise<MyDetails> => parseMyDetails(await call("my_details"));

export async function saveMyDetails(details: Record<string, string>, visibility: Record<string, Visibility>): Promise<void> {
  await call("save_my_details", { new_details: texts(details), new_visibility: visibility });
}

export async function saveMyPrivacy(p: Pick<MyDetails, "scrapsRead" | "scrapsWrite" | "showVisits" | "shareUpdates">): Promise<void> {
  await call("save_my_privacy", { read_scraps: p.scrapsRead, write_scraps: p.scrapsWrite, visits: p.showVisits, updates_on: p.shareUpdates });
}

export async function setMyBirthDate(born: string): Promise<void> {
  await call("set_my_birth_date", { born });
}

export const myBlocks = async (): Promise<Person[]> => parsePeople(await call("my_blocks"));
