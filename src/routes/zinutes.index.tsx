import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowRight, Lock, ShoppingBag, Truck } from "lucide-react";

import { describeConversation } from "@/lib/lf/conversations";
import { formatDate } from "@/lib/lf/format";
import { pageMeta } from "@/lib/lf/meta";
import { isMe, useAppState, useMyConversations } from "@/lib/lf/store";

export const Route = createFileRoute("/zinutes/")({
  head: () => ({
    meta: [
      ...pageMeta("Žinutės – Lost&Found AI", "Privatūs pokalbiai dėl daiktų grąžinimo ir turgaus prekių."),
      { name: "robots", content: "noindex" },
    ],
  }),
  component: MessagesPage,
});

function MessagesPage() {
  const state = useAppState();
  const conversations = useMyConversations();

  return (
    <div className="mx-auto max-w-3xl px-4 py-8">
      <h1 className="text-3xl font-extrabold sm:text-4xl">Žinutės</h1>
      <p className="mt-2 flex items-start gap-2 text-muted-foreground">
        <Lock className="mt-1 size-4 shrink-0" aria-hidden="true" />
        Privatūs pokalbiai dėl daiktų grąžinimo ir turgaus prekių. Juos mato tik pokalbio dalyviai.
      </p>

      {conversations.length > 0 ? (
        <ul className="mt-6 space-y-3">
          {conversations.map((c) => {
            const info = describeConversation(state, c);
            const last = state.chatMessages.filter((m) => m.conversationId === c.id).at(-1);
            const Icon = c.kind === "return" ? Truck : ShoppingBag;
            return (
              <li key={c.id}>
                <Link
                  to="/zinutes/$id"
                  params={{ id: c.id }}
                  className="grid grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-3 rounded-2xl border bg-card p-4 shadow-soft transition hover:border-primary"
                  data-testid="conversation"
                >
                  <span className="flex size-11 items-center justify-center rounded-full bg-accent text-accent-foreground">
                    <Icon className="size-5" aria-hidden="true" />
                  </span>
                  <div className="min-w-0">
                    <p className="text-xs font-semibold text-muted-foreground">
                      {info.kindLabel} · {info.other}
                    </p>
                    <p className="truncate font-semibold">{info.title}</p>
                    <p className="truncate text-sm text-muted-foreground">
                      {last ? `${isMe(last.senderId) ? "Jūs: " : ""}${last.body}` : "Žinučių dar nėra"}
                      {last ? ` · ${formatDate(last.createdAt)}` : ""}
                    </p>
                  </div>
                  <ArrowRight className="size-5 shrink-0 text-muted-foreground" aria-hidden="true" />
                </Link>
              </li>
            );
          })}
        </ul>
      ) : (
        <p className="mt-6 rounded-2xl border border-dashed p-8 text-center text-muted-foreground">
          Pokalbių dar nėra. Jie atsiranda, kai pateikiate siuntimo užklausą arba parašote turgaus pardavėjui.
        </p>
      )}
    </div>
  );
}
