'use client';

import React, { useState, useEffect, useRef, Suspense } from 'react';
import Link from 'next/link';
import { useSearchParams, useRouter } from 'next/navigation';
import {
  Video,
  Heart,
  MessageCircle,
  Share2,
  Search,
  Check,
  Plus,
  ExternalLink,
  Clock,
  Sparkles,
  UserCheck,
  LogIn,
  Globe,
  FileText,
  X
} from 'lucide-react';
import OfficialVerifiedBadge from '@/components/OfficialVerifiedBadge';
import DoctorPostCommentsModal from '@/components/DoctorPostCommentsModal';

interface FeedDoctor {
  id: string;
  name: string;
  slug: string;
  degrees: string;
  specialization: string;
  photoUrl?: string | null;
  followersCount?: number;
  hospital?: { id: string; name: string } | null;
}

interface FeedPostItem {
  id: string;
  doctorId: string;
  content: string;
  mediaType: 'NONE' | 'IMAGE' | 'YOUTUBE' | 'FACEBOOK' | string;
  mediaUrl?: string | null;
  videoTitle?: string | null;
  helpfulCount: number;
  sharesCount: number;
  commentsCount: number;
  createdAt: string;
  isFollowing: boolean;
  doctor: FeedDoctor;
}

function formatFacebookTime(dateStr: string): string {
  const diffMs = Math.max(0, Date.now() - new Date(dateStr).getTime());
  const mins = Math.floor(diffMs / 60000);
  if (mins < 1) return 'Just now';
  if (mins === 1) return '1 minute ago';
  if (mins < 60) return `${mins} minutes ago`;
  const hours = Math.floor(mins / 60);
  if (hours === 1) return 'an hour ago';
  if (hours < 24) return `${hours} hours ago`;
  const days = Math.floor(hours / 24);
  if (days === 1) return 'a day ago';
  if (days < 7) return `${days} days ago`;
  return new Date(dateStr).toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
}

function SmoothPostCaption({ text }: { text: string }) {
  const [isExpanded, setIsExpanded] = useState(false);
  const [isOverflowing, setIsOverflowing] = useState(false);
  const [maxHeight, setMaxHeight] = useState<string>('2.7em');
  const textRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = textRef.current;
    if (!el) return;
    const lineHeightPx = parseFloat(getComputedStyle(el).lineHeight) || 20.25;
    const twoLinesPx = lineHeightPx * 2 + 2;
    const overflowing = el.scrollHeight > twoLinesPx;
    setIsOverflowing(overflowing);
    if (!overflowing) {
      setMaxHeight('none');
    } else if (isExpanded) {
      setMaxHeight(`${el.scrollHeight}px`);
    } else {
      setMaxHeight(`${Math.round(lineHeightPx * 2)}px`);
    }
  }, [text, isExpanded]);

  const handleToggle = () => {
    const el = textRef.current;
    if (el && !isExpanded) {
      setMaxHeight(`${el.scrollHeight}px`);
    } else if (el && isExpanded) {
      const lineHeightPx = parseFloat(getComputedStyle(el).lineHeight) || 20.25;
      setMaxHeight(`${Math.round(lineHeightPx * 2)}px`);
    }
    setIsExpanded((prev) => !prev);
  };

  return (
    <div className="px-4 pb-3">
      <div className="relative text-[15px] font-normal text-[#050505] leading-[1.35]">
        <div
          ref={textRef}
          style={{ maxHeight: isOverflowing ? maxHeight : 'none' }}
          className="overflow-hidden transition-[max-height] duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] whitespace-pre-line"
        >
          <span>{text}</span>
          {isOverflowing && (
            <>
              {' '}
              <button
                type="button"
                onClick={handleToggle}
                className={`font-semibold text-[#65676B] hover:text-[#050505] hover:underline cursor-pointer inline transition-opacity duration-200 ${
                  isExpanded ? 'opacity-100' : 'opacity-0 pointer-events-none'
                }`}
              >
                See less
              </button>
            </>
          )}
        </div>

        {isOverflowing && (
          <button
            type="button"
            onClick={handleToggle}
            className={`absolute bottom-0 right-0 bg-gradient-to-l from-white via-white to-transparent pl-7 font-semibold text-[#65676B] hover:text-[#050505] hover:underline cursor-pointer transition-opacity duration-200 ${
              isExpanded ? 'opacity-0 pointer-events-none' : 'opacity-100'
            }`}
          >
            ... See more
          </button>
        )}
      </div>
    </div>
  );
}

function HealthFeedContent() {
  const searchParams = useSearchParams();
  const router = useRouter();
  const targetPostId = searchParams.get('postId') || '';

  const [posts, setPosts] = useState<FeedPostItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState<'all' | 'blog' | 'video' | 'following'>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [requiresLogin, setRequiresLogin] = useState(false);

  const [likedPostIds, setLikedPostIds] = useState<Record<string, boolean>>({});
  const [copiedPostId, setCopiedPostId] = useState<string | null>(null);
  const [activeCommentPost, setActiveCommentPost] = useState<FeedPostItem | null>(null);

  const fetchFeed = async (selectedFilter = filter, q = searchQuery) => {
    try {
      setLoading(true);
      const params = new URLSearchParams();
      params.set('filter', selectedFilter);
      if (q.trim()) params.set('q', q.trim());
      if (targetPostId) params.set('postId', targetPostId);

      const res = await fetch(`/api/health-feed?${params.toString()}`, { cache: 'no-store' });
      if (res.status === 401) {
        router.replace('/login?next=/health-tips');
        return;
      }
      const data = await res.json();
      if (data.success) {
        setPosts(data.posts || []);
        setIsAuthenticated(Boolean(data.authenticated));
        setRequiresLogin(Boolean(data.requiresLogin));
      }
    } catch (err) {
      console.error('Failed to load health feed:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    const timer = setTimeout(() => {
      fetchFeed(filter, searchQuery);
    }, 260);
    return () => clearTimeout(timer);
  }, [filter, searchQuery, targetPostId]);

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    fetchFeed(filter, searchQuery);
  };

  const handleToggleFollow = async (doctorId: string, currentlyFollowing: boolean) => {
    if (!isAuthenticated) {
      router.push('/login');
      return;
    }

    const action = currentlyFollowing ? 'UNFOLLOW' : 'FOLLOW';

    // Optimistic update across all posts by this doctor
    setPosts((prev) =>
      prev.map((p) => (p.doctorId === doctorId ? { ...p, isFollowing: !currentlyFollowing } : p))
    );

    try {
      const res = await fetch('/api/doctor/posts', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action, doctorId }),
      });

      if (res.status === 401) {
        setPosts((prev) =>
          prev.map((p) => (p.doctorId === doctorId ? { ...p, isFollowing: currentlyFollowing } : p))
        );
        router.push('/login');
        return;
      }

      const data = await res.json();
      if (!data.success) {
        setPosts((prev) =>
          prev.map((p) => (p.doctorId === doctorId ? { ...p, isFollowing: currentlyFollowing } : p))
        );
      }
    } catch {
      setPosts((prev) =>
        prev.map((p) => (p.doctorId === doctorId ? { ...p, isFollowing: currentlyFollowing } : p))
      );
    }
  };

  const handleReactHelpful = async (postId: string) => {
    const alreadyLiked = Boolean(likedPostIds[postId]);
    setLikedPostIds((prev) => ({ ...prev, [postId]: !alreadyLiked }));
    setPosts((prev) =>
      prev.map((p) =>
        p.id === postId
          ? { ...p, helpfulCount: Math.max(0, p.helpfulCount + (alreadyLiked ? -1 : 1)) }
          : p
      )
    );

    try {
      await fetch('/api/doctor/posts', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'REACT', postId }),
      });
    } catch {}
  };

  const handleSharePost = async (post: FeedPostItem) => {
    const shareUrl =
      typeof window !== 'undefined'
        ? `${window.location.origin}/health-tips?postId=${post.id}`
        : '';

    try {
      if (navigator.share) {
        await navigator.share({
          title: post.videoTitle || `${post.doctor.name} - স্বাস্থ্য বার্তা`,
          text: post.content.slice(0, 120),
          url: shareUrl,
        });
      } else if (navigator.clipboard && shareUrl) {
        await navigator.clipboard.writeText(shareUrl);
        setCopiedPostId(post.id);
        setTimeout(() => setCopiedPostId(null), 2000);
      }
    } catch {}

    setPosts((prev) =>
      prev.map((p) => (p.id === post.id ? { ...p, sharesCount: p.sharesCount + 1 } : p))
    );

    fetch('/api/doctor/posts', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ action: 'SHARE', postId: post.id }),
    }).catch(() => {});
  };

  return (
    <div className="bg-[#F4F7FB] py-5 sm:py-8 px-3.5 sm:px-6 font-bengali">
      <div className="max-w-2xl mx-auto space-y-5">
        {/* Minimal Search & 4-Tab Filter Bar */}
        <div className="bg-white rounded-2xl p-4 border border-slate-200/80 shadow-xs space-y-3">
          {/* Search Input */}
          <form onSubmit={handleSearch} className="relative">
            <Search className="w-4 h-4 text-slate-400 absolute left-4 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search doctors, diseases, or topics..."
              className="w-full pl-11 pr-28 py-3 rounded-2xl border border-slate-200 bg-[#F4F6F9] focus:bg-white text-sm text-[#050505] placeholder:text-slate-400 outline-none focus:border-[#649DD3] focus:ring-2 focus:ring-[#649DD3]/15 transition"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                className="absolute right-[86px] top-1/2 -translate-y-1/2 p-1 rounded-full text-slate-400 hover:text-slate-600 hover:bg-slate-200/70 cursor-pointer"
                aria-label="Clear search"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
            <button
              type="submit"
              className="absolute right-1.5 top-1/2 -translate-y-1/2 px-4 py-2 rounded-xl bg-[#649DD3] hover:bg-[#528bc2] text-white text-xs font-semibold cursor-pointer transition shadow-2xs"
            >
              Search
            </button>
          </form>

          {/* 4 Clean Filter Pills */}
          <div className="flex items-center gap-2 overflow-x-auto pb-0.5 scrollbar-none">
            {[
              { id: 'all', label: 'All Posts' },
              { id: 'blog', label: 'Blogs', icon: FileText },
              { id: 'video', label: 'Videos', icon: Video },
              { id: 'following', label: 'Following', icon: UserCheck },
            ].map((tab) => {
              const Icon = tab.icon;
              const active = filter === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setFilter(tab.id as any)}
                  className={`px-3.5 py-1.5 rounded-full text-xs font-semibold flex items-center gap-1.5 whitespace-nowrap transition cursor-pointer ${
                    active
                      ? 'bg-[#649DD3] text-white shadow-2xs'
                      : 'bg-[#F0F2F5] text-[#050505] hover:bg-slate-200/80'
                  }`}
                >
                  {Icon && <Icon className="w-3.5 h-3.5" />}
                  <span>{tab.label}</span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Feed Content */}
        {loading ? (
          <div className="space-y-4">
            {[1, 2].map((n) => (
              <div
                key={n}
                className="bg-white rounded-3xl p-5 border border-slate-200/80 animate-pulse space-y-3"
              >
                <div className="flex items-center gap-3">
                  <div className="w-11 h-11 rounded-2xl bg-slate-200" />
                  <div className="space-y-1.5 flex-1">
                    <div className="h-3.5 bg-slate-200 rounded w-1/3" />
                    <div className="h-2.5 bg-slate-100 rounded w-1/4" />
                  </div>
                </div>
                <div className="h-20 bg-slate-100 rounded-2xl" />
              </div>
            ))}
          </div>
        ) : requiresLogin ? (
          <div className="bg-white rounded-2xl p-8 border border-slate-200/80 text-center space-y-3">
            <UserCheck className="w-9 h-9 text-[#0866FF] mx-auto" />
            <h3 className="text-base font-bold text-[#050505]">Sign in to view followed doctors</h3>
            <p className="text-xs text-[#65676B] max-w-sm mx-auto">
              Follow your favorite doctors and get notified whenever they share a new video or health update.
            </p>
            <Link
              href="/login"
              className="inline-flex items-center gap-2 px-5 py-2 rounded-full bg-[#0866FF] hover:bg-[#0052D6] text-white text-xs font-semibold shadow-xs"
            >
              <LogIn className="w-4 h-4" />
              <span>Sign In</span>
            </Link>
          </div>
        ) : posts.length === 0 ? (
          <div className="bg-white rounded-2xl p-10 border border-slate-200/80 text-center space-y-2">
            <Sparkles className="w-8 h-8 text-slate-300 mx-auto" />
            <h3 className="text-sm font-bold text-[#050505]">No posts yet</h3>
            <p className="text-xs text-[#65676B]">
              Videos and health updates shared by doctors will appear here.
            </p>
          </div>
        ) : (
          <div className="space-y-4">
            {posts.map((post) => {
              const docHref = `/doctors/${post.doctor.slug || post.doctor.id}`;
              const isLiked = Boolean(likedPostIds[post.id]);

              return (
                <article
                  key={post.id}
                  className={`bg-white rounded-3xl border shadow-xs overflow-hidden transition ${
                    targetPostId === post.id
                      ? 'border-sky-400 ring-2 ring-sky-200'
                      : 'border-slate-200/80'
                  }`}
                >
                  {/* Top: Exact Facebook Post Header Alignment */}
                  <div className="px-4 pt-3.5 pb-2.5 flex items-center gap-2.5">
                    <Link href={docHref} className="shrink-0">
                      <img
                        src={
                          post.doctor.photoUrl ||
                          'https://images.unsplash.com/photo-1559839734-2b71ea197ec2?w=300&auto=format&fit=crop&q=80'
                        }
                        alt={post.doctor.name}
                        className="w-10 h-10 rounded-full object-cover border border-slate-200 bg-slate-100"
                      />
                    </Link>

                    <div className="min-w-0 flex-1">
                      {/* Line 1: Name + Verified Badge · Follow */}
                      <div className="flex flex-wrap items-center gap-x-1 leading-[1.3333]">
                        <Link
                          href={docHref}
                          className="text-[15px] font-semibold text-[#050505] hover:underline inline-flex items-center gap-1"
                        >
                          <span>{post.doctor.name}</span>
                          <OfficialVerifiedBadge className="w-[15px] h-[15px] shrink-0" />
                        </Link>
                        <span className="text-[15px] font-semibold text-[#65676B]">&middot;</span>
                        <button
                          type="button"
                          onClick={() => handleToggleFollow(post.doctorId, post.isFollowing)}
                          className={`text-[15px] font-semibold hover:underline cursor-pointer ${
                            post.isFollowing ? 'text-[#65676B]' : 'text-[#0866FF]'
                          }`}
                        >
                          {post.isFollowing ? 'Following' : 'Follow'}
                        </button>
                      </div>

                      {/* Line 2: English Relative Timestamp · Globe */}
                      <div className="flex items-center gap-1 text-[13px] font-normal text-[#65676B] leading-[1.2308] mt-0.5">
                        <span>{formatFacebookTime(post.createdAt)}</span>
                        <span>&middot;</span>
                        <Globe className="w-3 h-3 text-[#65676B] shrink-0" aria-hidden="true" />
                      </div>
                    </div>
                  </div>

                  {/* Post Caption (Smooth 2-Line Expand/Collapse with "... See more" / "See less") */}
                  <SmoothPostCaption text={(post.content || post.videoTitle || '').trim()} />

                  {/* Media: Edge-to-Edge Facebook Style */}
                  {post.mediaType === 'YOUTUBE' && post.mediaUrl && (
                    <div className="w-full aspect-video bg-slate-950 border-y border-slate-100">
                      <iframe
                        src={`https://www.youtube.com/embed/${post.mediaUrl}`}
                        title={post.videoTitle || post.doctor.name}
                        allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                        allowFullScreen
                        className="w-full h-full"
                      />
                    </div>
                  )}

                  {post.mediaType === 'IMAGE' && post.mediaUrl && (
                    <div className="w-full border-y border-slate-100 bg-slate-50">
                      <img
                        src={post.mediaUrl}
                        alt={post.videoTitle || post.doctor.name}
                        className="w-full max-h-[460px] object-cover"
                      />
                    </div>
                  )}

                  {post.mediaType === 'FACEBOOK' && post.mediaUrl && (
                    <div className="px-4 pb-3">
                      <a
                        href={post.mediaUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="flex items-center justify-between p-3.5 rounded-xl bg-sky-50 border border-sky-200 text-sky-800 text-xs font-bold hover:bg-sky-100 transition"
                      >
                        <span className="flex items-center gap-2">
                          <Video className="w-4 h-4 text-sky-600" />
                          <span>Watch Video</span>
                        </span>
                        <ExternalLink className="w-4 h-4" />
                      </a>
                    </div>
                  )}

                  {/* Footer Actions */}
                  <div className="px-4 sm:px-5 py-3 border-t border-slate-100 flex items-center justify-between gap-2 bg-slate-50/50">
                    <div className="flex items-center gap-2 sm:gap-3">
                      <button
                        type="button"
                        onClick={() => handleReactHelpful(post.id)}
                        className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold transition cursor-pointer ${
                          isLiked
                            ? 'bg-rose-50 text-rose-600 border border-rose-200'
                            : 'text-slate-600 hover:bg-slate-100'
                        }`}
                      >
                        <Heart className={`w-3.5 h-3.5 ${isLiked ? 'fill-rose-500 text-rose-500' : ''}`} />
                        <span>{post.helpfulCount}</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => setActiveCommentPost(post)}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold text-slate-600 hover:bg-slate-100 transition cursor-pointer"
                      >
                        <MessageCircle className="w-3.5 h-3.5" />
                        <span>{post.commentsCount}</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => handleSharePost(post)}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold text-slate-600 hover:bg-slate-100 transition cursor-pointer"
                      >
                        <Share2 className="w-3.5 h-3.5" />
                        <span>{copiedPostId === post.id ? 'Copied' : post.sharesCount}</span>
                      </button>
                    </div>

                    <Link
                      href={docHref}
                      className="px-3.5 py-1.5 rounded-full bg-[#649DD3] hover:bg-[#528bc2] text-white text-xs font-semibold whitespace-nowrap transition"
                    >
                      Book Serial →
                    </Link>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </div>

      {/* Comments Modal */}
      {activeCommentPost && (
        <DoctorPostCommentsModal
          isOpen={Boolean(activeCommentPost)}
          onClose={() => setActiveCommentPost(null)}
          postId={activeCommentPost.id}
          doctorName={activeCommentPost.doctor.name}
          initialCommentsCount={activeCommentPost.commentsCount}
        />
      )}
    </div>
  );
}

export default function HealthTipsPage() {
  return (
    <Suspense
      fallback={
        <div className="p-10 text-center text-xs font-bold text-slate-400">
          স্বাস্থ্য বার্তা লোড হচ্ছে...
        </div>
      }
    >
      <HealthFeedContent />
    </Suspense>
  );
}
