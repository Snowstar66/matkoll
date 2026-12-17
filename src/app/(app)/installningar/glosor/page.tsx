import { redirect } from "next/navigation";

// Glosor moved out of Inställningar and is now Språkträning, in the account's menu: a bookmark of the old address goes there.
export default function WordsPage(): never {
  redirect("/sprak");
}
