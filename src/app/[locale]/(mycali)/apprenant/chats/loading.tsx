import {
  ChannelListSkeleton,
  ConversationSkeleton,
} from "@/components/learner/chats/ChatsSkeleton";

/** Changement de canal : squelette de la conversation (la liste reste affichée). */
export default function Loading() {
  return (
    <>
      <ChannelListSkeleton className="w-full lg:hidden" />
      <ConversationSkeleton />
    </>
  );
}
