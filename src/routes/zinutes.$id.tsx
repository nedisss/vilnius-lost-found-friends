import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowLeft } from "lucide-react";

import { Thread } from "@/components/lf/extras";
import { Button } from "@/components/ui/button";
import { describeConversation } from "@/lib/lf/conversations";
import { pageMeta } from "@/lib/lf/meta";
import { useAppState, useMyConversations } from "@/lib/lf/store";

export const Route = createFileRoute("/zinutes/$id")({
  head: () => ({
    meta: [...pageMeta("Pokalbis – Lost&Found AI", "Privatus pokalbis Lost&Found AI platformoje."), { name: "robots", content: "noindex" }],
  }),
  component: ConversationPage,
});

function ConversationPage() {
  const { id } = Route.useParams();
  const state = useAppState();
  const conversation = useMyConversations().find((c) => c.id === id);

  if (!conversation) {
    return (
      <div className="mx-auto max-w-xl px-4 py-20 text-center">
        <h1 className="text-3xl font-bold">Pokalbis nerastas</h1>
        <Button asChild className="mt-6">
          <Link to="/zinutes">Visos žinutės</Link>
        </Button>
      </div>
    );
  }

  const info = describeConversation(state, conversation);
  const productExists = conversation.kind === "market" && state.products.some((p) => p.id === conversation.refId);
  const requestExists = conversation.kind === "return" && state.shippingRequests.some((r) => r.id === conversation.refId);

  return (
    <div className="mx-auto max-w-3xl px-4 py-6">
      <Link to="/zinutes" className="inline-flex items-center gap-1.5 text-sm font-medium text-muted-foreground hover:text-foreground">
        <ArrowLeft className="size-4" aria-hidden="true" />
        Visos žinutės
      </Link>
      <p className="mt-4 text-sm font-semibold text-muted-foreground">
        {info.kindLabel} · {info.other}
      </p>
      <h1 className="text-2xl font-extrabold sm:text-3xl">{info.title}</h1>
      {productExists ? (
        <Link to="/turgus/$id" params={{ id: conversation.refId }} className="mt-1 inline-block text-sm font-semibold text-primary hover:underline">
          Atidaryti prekę
        </Link>
      ) : null}
      {requestExists ? (
        <Link to="/siuntimas/$id" params={{ id: conversation.refId }} className="mt-1 inline-block text-sm font-semibold text-primary hover:underline">
          Atidaryti siuntimo užklausą
        </Link>
      ) : null}
      <Thread conversationId={conversation.id} className="mt-4" />
    </div>
  );
}
