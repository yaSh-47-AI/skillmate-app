import { Link } from 'react-router-dom';
import {
  Bookmark,
  Check,
  Loader2,
  MessageCircle,
  Send,
  ThumbsDown,
  ThumbsUp,
  Trash2,
} from 'lucide-react';
import { Avatar } from '../ui/Avatar.jsx';
import { Card } from '../ui/Card.jsx';
import { formatRelativeTime } from '../../utils/formatters.js';
import { resolveMediaUrl } from '../../config/env.js';

export function formatPostAge(isoString) {
  const rel = formatRelativeTime(isoString);
  if (!rel) return '';
  if (rel === 'now') return 'just now';
  if (/^\d+[mhd]$/.test(rel)) return `${rel} ago`;
  return rel;
}

export function PostCard({
  post,
  currentUserId,
  isHighlighted = false,
  showFollowButton = true,
  onVote,
  onToggleSave,
  onToggleFollow,
  onDelete,
  deleting = false,
  onTagClick,
  onImageClick,
  commentsOpen = false,
  onToggleComments,
  comments = [],
  loadingComments = false,
  commentDraft = '',
  onCommentDraftChange,
  onSubmitComment,
  submittingComment = false,
  onShare,
  copied = false,
}) {
  const isOwner = post.user_id === currentUserId;
  const authorUsername = post.author?.username;
  const profilePath = authorUsername ? `/u/${authorUsername}` : '/profile';
  const mediaSrc = resolveMediaUrl(post.media_url);

  return (
    <Card
      className={`p-4 space-y-3.5 transition-colors ${
        isHighlighted ? 'border-[#6366F1]/50' : ''
      }`}
    >
      {/* Post Header */}
      <div className="flex items-start justify-between gap-2.5">
        <div className="flex items-center gap-2.5 min-w-0">
          <Link
            to={profilePath}
            className="shrink-0 rounded-full active:scale-95 transition-transform"
            aria-label={`View ${post.author?.fullName || 'student'}'s profile`}
          >
            <Avatar
              name={post.author?.fullName}
              src={post.author?.avatarUrl}
              size="sm"
            />
          </Link>

          <div className="min-w-0">
            <div className="flex items-center gap-1.5 flex-wrap">
              <Link
                to={profilePath}
                className="text-sm font-semibold text-[#FAFAFA] hover:text-[#818CF8] transition-colors truncate"
              >
                {post.author?.fullName || 'Student'}
              </Link>

              {authorUsername && (
                <Link
                  to={profilePath}
                  className="text-xs text-[#71717A] truncate"
                >
                  @{authorUsername}
                </Link>
              )}

              {showFollowButton && !isOwner && onToggleFollow && (
                <button
                  type="button"
                  onClick={() =>
                    onToggleFollow(post.user_id, Boolean(post.author_is_following))
                  }
                  aria-pressed={Boolean(post.author_is_following)}
                  className={`ml-0.5 rounded-full px-2.5 py-0.5 text-[11px] font-semibold border active:scale-[0.96] transition duration-150 cursor-pointer ${
                    post.author_is_following
                      ? 'bg-[#18181B] border-white/[0.1] text-[#A1A1AA]'
                      : 'bg-[#6366F1]/14 border-[#6366F1]/30 text-[#818CF8]'
                  }`}
                >
                  {post.author_is_following ? 'Following' : 'Follow'}
                </button>
              )}

              <span className="text-xs text-[#71717A] tabular-nums">
                · {formatPostAge(post.created_at)}
              </span>
            </div>

            {post.author?.college && (
              <p className="text-xs text-[#A1A1AA] truncate">
                {post.author.college}
              </p>
            )}
          </div>
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          {post.skill_tag && (
            <button
              type="button"
              onClick={() => onTagClick?.(post.skill_tag)}
              className="rounded-full bg-[#6366F1]/14 border border-[#6366F1]/25 px-2.5 py-1 text-[11px] font-semibold text-[#818CF8] active:scale-[0.96] transition duration-150 cursor-pointer"
            >
              {post.skill_tag}
            </button>
          )}

          {isOwner && onDelete && (
            <button
              type="button"
              onClick={() => onDelete(post.id)}
              disabled={deleting}
              aria-label="Delete post"
              className="h-8 w-8 rounded-lg flex items-center justify-center text-[#71717A] hover:text-[#F87171] active:scale-95 transition duration-150 cursor-pointer disabled:opacity-50"
            >
              {deleting ? (
                <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
              ) : (
                <Trash2 className="h-4 w-4" aria-hidden="true" />
              )}
            </button>
          )}
        </div>
      </div>

      {/* Post Content */}
      <div className="space-y-1.5">
        <h2 className="text-base font-semibold tracking-tight text-[#FAFAFA] leading-snug">
          {post.title}
        </h2>
        {post.body && (
          <p className="text-sm text-[#A1A1AA] leading-relaxed whitespace-pre-wrap break-words">
            {post.body}
          </p>
        )}
      </div>

      {/* Media Container */}
      {mediaSrc && post.media_type === 'image' && (
        <button
          type="button"
          onClick={() => onImageClick?.({ url: mediaSrc, title: post.title })}
          className="block w-full rounded-xl overflow-hidden border border-white/[0.08] bg-[#09090B] active:scale-[0.99] transition-transform cursor-zoom-in"
        >
          <img
            src={mediaSrc}
            alt={post.title}
            loading="lazy"
            className="w-full max-h-[420px] object-cover"
          />
        </button>
      )}

      {mediaSrc && post.media_type === 'video' && (
        <div className="rounded-xl overflow-hidden border border-white/[0.08] bg-[#09090B]">
          <video
            src={mediaSrc}
            controls
            playsInline
            preload="metadata"
            className="w-full max-h-[420px] bg-black"
          />
        </div>
      )}

      {/* Action Bar */}
      <div className="flex items-center gap-2 pt-0.5">
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => onVote(post.id, 1)}
            aria-label="Like"
            aria-pressed={post.user_vote === 1}
            className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-semibold active:scale-[0.96] transition duration-150 cursor-pointer ${
              post.user_vote === 1
                ? 'bg-[#6366F1]/15 border-[#6366F1]/35 text-[#818CF8]'
                : 'bg-[#18181B] border-white/[0.08] text-[#A1A1AA]'
            }`}
          >
            <ThumbsUp
              className={`h-3.5 w-3.5 ${
                post.user_vote === 1 ? 'fill-[#6366F1] text-[#6366F1]' : ''
              }`}
              aria-hidden="true"
            />
            <span className="tabular-nums">{post.likes_count}</span>
          </button>

          <button
            type="button"
            onClick={() => onVote(post.id, -1)}
            aria-label="Dislike"
            aria-pressed={post.user_vote === -1}
            className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-semibold active:scale-[0.96] transition duration-150 cursor-pointer ${
              post.user_vote === -1
                ? 'bg-[#F43F5E]/15 border-[#F43F5E]/35 text-[#F43F5E]'
                : 'bg-[#18181B] border-white/[0.08] text-[#A1A1AA]'
            }`}
          >
            <ThumbsDown
              className={`h-3.5 w-3.5 ${
                post.user_vote === -1 ? 'fill-[#F43F5E] text-[#F43F5E]' : ''
              }`}
              aria-hidden="true"
            />
            <span className="tabular-nums">{post.dislikes_count}</span>
          </button>

          <button
            type="button"
            onClick={() => onToggleComments(post.id)}
            aria-label="Comments"
            aria-expanded={commentsOpen}
            className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-semibold active:scale-[0.96] transition duration-150 cursor-pointer ${
              commentsOpen
                ? 'bg-[#6366F1]/15 border-[#6366F1]/35 text-[#818CF8]'
                : 'bg-[#18181B] border-white/[0.08] text-[#A1A1AA]'
            }`}
          >
            <MessageCircle className="h-3.5 w-3.5" aria-hidden="true" />
            <span className="tabular-nums">{post.comments_count}</span>
          </button>
        </div>

        <div className="ml-auto flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => onToggleSave(post.id)}
            aria-label={post.is_saved ? 'Saved' : 'Save'}
            aria-pressed={post.is_saved}
            className={`h-8 w-8 rounded-full border flex items-center justify-center active:scale-95 transition duration-150 cursor-pointer ${
              post.is_saved
                ? 'bg-[#6366F1]/15 border-[#6366F1]/35 text-[#818CF8]'
                : 'bg-[#18181B] border-white/[0.08] text-[#A1A1AA]'
            }`}
          >
            <Bookmark
              className={`h-3.5 w-3.5 ${
                post.is_saved ? 'fill-[#6366F1] text-[#6366F1]' : ''
              }`}
              aria-hidden="true"
            />
          </button>

          <button
            type="button"
            onClick={() => onShare(post.id)}
            aria-label={copied ? 'Copied' : 'Share'}
            className={`h-8 w-8 rounded-full border flex items-center justify-center active:scale-95 transition duration-150 cursor-pointer ${
              copied
                ? 'bg-[#10B981]/15 border-[#10B981]/35 text-[#10B981]'
                : 'bg-[#18181B] border-white/[0.08] text-[#A1A1AA]'
            }`}
          >
            {copied ? (
              <Check className="h-3.5 w-3.5 text-[#10B981]" aria-hidden="true" />
            ) : (
              <Send className="h-3.5 w-3.5" aria-hidden="true" />
            )}
          </button>
        </div>
      </div>

      {/* Inline Comments Section */}
      {commentsOpen && (
        <div className="pt-3 border-t border-white/[0.08] space-y-3">
          <form
            onSubmit={(e) => onSubmitComment(e, post.id)}
            className="flex items-center gap-2"
          >
            <input
              type="text"
              value={commentDraft}
              onChange={(e) => onCommentDraftChange(post.id, e.target.value)}
              placeholder="Write a reply…"
              aria-label="Write a reply"
              maxLength={2000}
              className="studio-input flex-1 min-w-0 rounded-full bg-[#09090B] border border-white/[0.08] focus:border-[#6366F1]/80 px-4 py-2 text-xs text-[#FAFAFA] placeholder:text-[#71717A]"
            />
            <button
              type="submit"
              disabled={submittingComment || !commentDraft.trim()}
              aria-label="Send reply"
              className="h-9 w-9 rounded-full bg-[#6366F1] text-white hover:bg-[#4F46E5] active:scale-95 flex items-center justify-center shrink-0 transition duration-150 cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed"
            >
              {submittingComment ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
              ) : (
                <Send className="h-3.5 w-3.5" aria-hidden="true" />
              )}
            </button>
          </form>

          {loadingComments ? (
            <p className="text-xs text-[#71717A] py-1">Loading comments…</p>
          ) : comments.length === 0 ? (
            <p className="text-xs text-[#71717A] py-1">
              No replies yet. Start the thread.
            </p>
          ) : (
            <div className="space-y-2.5">
              {comments.map((comment) => {
                const commentProfile = comment.author?.username
                  ? `/u/${comment.author.username}`
                  : '/profile';
                return (
                  <div
                    key={comment.id}
                    className="flex items-start gap-2.5 rounded-xl bg-[#09090B]/60 border border-white/[0.06] px-3 py-2.5"
                  >
                    <Link to={commentProfile} className="shrink-0">
                      <Avatar
                        name={comment.author?.fullName}
                        src={comment.author?.avatarUrl}
                        size="sm"
                      />
                    </Link>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-2 flex-wrap">
                        <Link
                          to={commentProfile}
                          className="text-xs font-semibold text-[#FAFAFA]"
                        >
                          {comment.author?.fullName || 'Student'}
                        </Link>
                        {comment.author?.username && (
                          <Link
                            to={commentProfile}
                            className="text-[11px] text-[#71717A]"
                          >
                            @{comment.author.username}
                          </Link>
                        )}
                        <span className="text-[11px] text-[#71717A] tabular-nums">
                          {formatPostAge(comment.created_at)}
                        </span>
                      </div>
                      <p className="text-xs text-[#A1A1AA] mt-0.5 leading-relaxed whitespace-pre-wrap break-words">
                        {comment.content}
                      </p>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}
    </Card>
  );
}
