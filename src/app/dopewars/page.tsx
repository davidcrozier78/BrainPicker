import { Metadata } from "next";
import { DopeWarsGame } from "@/components/dopewars-game";

export const metadata: Metadata = {
  title: "Beer Wars: East Belfast",
  description:
    "Trade beer across East Belfast. Buy low, sell high, dodge the peelers, and become the ultimate beer baron.",
};

export default function DopeWarsPage() {
  return <DopeWarsGame />;
}
