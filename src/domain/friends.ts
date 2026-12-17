import { flag, list, row } from "./parse";
import { parseHead, parsePerson, type Person, type PersonHead } from "./person";

/** Quem é meu amigo, com o que as mensagens e as listas precisam. `active`: a conta tem acesso. */
export interface Friend extends Person { active: boolean }
export interface FriendsOverview { friends: Friend[]; incoming: PersonHead[]; outgoing: PersonHead[] }

/** my_friends(): amigos e pedidos pendentes dos dois lados. */
export function parseFriendsOverview(value: unknown): FriendsOverview {
  const r = row(value);
  const friends = list(r.friends, (v): Friend | null => {
    const person = parsePerson(v);
    return person && { ...person, open: true, active: flag(row(v).active) };
  });
  return { friends, incoming: list(r.incoming, parseHead), outgoing: list(r.outgoing, parseHead) };
}
