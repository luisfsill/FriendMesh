import { type FriendsOverview, parseFriendsOverview } from "@/domain/friends";

import { call } from "./rpc";

export async function setMyUsername(username: string): Promise<void> {
  await call("set_my_username", { new_username: username });
}
export async function usernameAvailable(candidate: string): Promise<boolean> {
  return (await call("username_available", { candidate })) === true;
}
export async function setMySearchable(on: boolean): Promise<void> {
  await call("set_my_searchable", { on_search: on });
}
export async function sendFriendRequest(id: string): Promise<"sent" | "accepted"> {
  return (await call("send_friend_request", { uid: id })) === "accepted" ? "accepted" : "sent";
}
export async function respondFriendRequest(id: string, accept: boolean): Promise<void> {
  await call("respond_friend_request", { uid: id, accept });
}
export async function cancelFriendRequest(id: string): Promise<void> {
  await call("cancel_friend_request", { uid: id });
}
export async function removeFriend(id: string): Promise<void> {
  await call("remove_friend", { uid: id });
}
export async function blockUser(id: string): Promise<void> {
  await call("block_user", { uid: id });
}
export async function unblockUser(id: string): Promise<void> {
  await call("unblock_user", { uid: id });
}
export const myFriends = async (): Promise<FriendsOverview> => parseFriendsOverview(await call("my_friends"));
