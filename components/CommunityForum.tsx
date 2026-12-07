
import React, { useState, useEffect } from 'react';
import { Search, MessageCircle, Heart, Send, User, ArrowRight, Plus, X, ThumbsUp, Star, Flame, Users } from 'lucide-react';
import { ForumPost, ForumComment } from '../types';

interface CommunityForumProps {
  onClose: () => void;
}

const INITIAL_POSTS: ForumPost[] = [
  {
    id: '1',
    author: 'محمد رضایی',
    title: 'مشکل در ثبت نام وام ازدواج',
    content: 'سلام دوستان، سایت وام ازدواج ارور کد ملی میده با اینکه همه چی درسته. کسی میدونه راه حل چیه؟',
    likes: 12,
    date: '1404/11/15',
    tags: ['وام', 'ثبت احوال'],
    views: 150,
    comments: [
      { id: 'c1', author: 'علی کریمی', content: 'باید فیلترشکن رو خاموش کنی و با IP ایران بری. مرورگر فایرفاکس بهتر جواب میده.', likes: 45, date: '1404/11/15' },
      { id: 'c2', author: 'سارا', content: 'منم همین مشکل رو داشتم، تاریخ تولد رو دستی تایپ کن نه با تقویم.', likes: 8, date: '1404/11/16' }
    ]
  },
  {
    id: '2',
    author: 'کافی نت مرکزی',
    title: 'مدارک لازم برای تعویض پلاک',
    content: 'لیست دقیق مدارک برای تعویض پلاک موتور چیه؟ مشتری گیر کرده.',
    likes: 5,
    date: '1404/11/17',
    tags: ['خودرو', 'راهور'],
    views: 89,
    comments: [
      { id: 'c3', author: 'حسین', content: 'برگ سبز، کارت موتور، بیمه شخص ثالث و مفاصا حساب شهرداری.', likes: 2, date: '1404/11/17' }
    ]
  }
];

const CommunityForum: React.FC<CommunityForumProps> = ({ onClose }) => {
  const [posts, setPosts] = useState<ForumPost[]>([]);
  const [activeTab, setActiveTab] = useState<'forum' | 'faq'>('forum');
  const [selectedPost, setSelectedPost] = useState<ForumPost | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [showNewPost, setShowNewPost] = useState(false);
  
  const [newTitle, setNewTitle] = useState('');
  const [newContent, setNewContent] = useState('');
  const [newAuthor, setNewAuthor] = useState('');
  const [commentInput, setCommentInput] = useState('');

  useEffect(() => {
    const saved = localStorage.getItem('forum_posts');
    if (saved) {
      setPosts(JSON.parse(saved));
    } else {
      setPosts(INITIAL_POSTS);
    }
  }, []);

  useEffect(() => {
    localStorage.setItem('forum_posts', JSON.stringify(posts));
  }, [posts]);

  const faqPosts = posts.filter(p => p.likes >= 10 || p.comments.some(c => c.likes >= 10));
  
  const filteredPosts = posts.filter(p => 
    p.title.includes(searchQuery) || 
    p.content.includes(searchQuery) ||
    p.tags.some(t => t.includes(searchQuery))
  );

  const handleCreatePost = () => {
    if (!newTitle || !newContent || !newAuthor) return;
    const newPost: ForumPost = {
      id: Date.now().toString(),
      title: newTitle,
      content: newContent,
      author: newAuthor,
      likes: 0,
      views: 0,
      comments: [],
      date: new Date().toLocaleDateString('fa-IR'),
      tags: []
    };
    setPosts([newPost, ...posts]);
    setShowNewPost(false);
    setNewTitle('');
    setNewContent('');
    setNewAuthor('');
  };

  const handleAddComment = () => {
    if (!commentInput || !selectedPost) return;
    const newComment: ForumComment = {
      id: Date.now().toString(),
      author: 'کاربر مهمان',
      content: commentInput,
      likes: 0,
      date: new Date().toLocaleDateString('fa-IR')
    };

    const updatedPosts = posts.map(p => {
      if (p.id === selectedPost.id) {
        return { ...p, comments: [...p.comments, newComment] };
      }
      return p;
    });

    setPosts(updatedPosts);
    setSelectedPost({ ...selectedPost, comments: [...selectedPost.comments, newComment] });
    setCommentInput('');
  };

  const toggleLikePost = (postId: string) => {
    const updatedPosts = posts.map(p => {
      if (p.id === postId) {
        const isLiked = !p.isLiked;
        return { ...p, isLiked, likes: isLiked ? p.likes + 1 : p.likes - 1 };
      }
      return p;
    });
    setPosts(updatedPosts);
    if (selectedPost && selectedPost.id === postId) {
        const updated = updatedPosts.find(p => p.id === postId);
        if (updated) setSelectedPost(updated);
    }
  };

  const toggleLikeComment = (postId: string, commentId: string) => {
    const updatedPosts = posts.map(p => {
      if (p.id === postId) {
        const updatedComments = p.comments.map(c => {
          if (c.id === commentId) {
             const isLiked = !c.isLiked;
             return { ...c, isLiked, likes: isLiked ? c.likes + 1 : c.likes - 1 };
          }
          return c;
        });
        return { ...p, comments: updatedComments };
      }
      return p;
    });
    setPosts(updatedPosts);
    if (selectedPost && selectedPost.id === postId) {
        const updated = updatedPosts.find(p => p.id === postId);
        if (updated) setSelectedPost(updated);
    }
  };

  return (
    <div className="absolute inset-0 z-[10] bg-transparent backdrop-blur-none flex items-start justify-center px-0 pb-6 pt-0">
      <div className="bg-[#0f172a] w-full h-[88vh] rounded-[2.5rem] border border-white/20 shadow-2xl flex flex-col overflow-hidden relative text-white">
        
        <div className="flex justify-between items-center p-6 border-b border-white/10 bg-gradient-to-r from-blue-900/20 to-purple-900/20">
          <div className="flex items-center gap-3">
            <div className="bg-blue-500 p-2 rounded-xl">
               <Users className="text-white" size={24} />
            </div>
            <div>
               <h2 className="text-2xl font-bold">انجمن گفتگو همکاران</h2>
               <p className="text-xs text-white/50">محلی برای اشتراک تجربه و حل مشکلات</p>
            </div>
          </div>
          <button onClick={onClose} className="p-2 hover:bg-white/10 rounded-full transition-colors text-white/60 hover:text-white">
            <X size={24} />
          </button>
        </div>

        <div className="flex-1 flex overflow-hidden">
            <div className={`w-full md:w-1/3 border-l border-white/10 flex flex-col ${selectedPost ? 'hidden md:flex' : 'flex'}`}>
                <div className="p-4 space-y-4 border-b border-white/10">
                    <div className="flex bg-white/5 p-1 rounded-xl">
                        <button 
                            onClick={() => { setActiveTab('forum'); setSelectedPost(null); }}
                            className={`flex-1 py-2 text-sm font-bold rounded-lg transition-all ${activeTab === 'forum' ? 'bg-blue-600 shadow-lg' : 'hover:bg-white/5 text-white/50'}`}
                        >
                            همه گفتگوها
                        </button>
                        <button 
                            onClick={() => { setActiveTab('faq'); setSelectedPost(null); }}
                            className={`flex-1 py-2 text-sm font-bold rounded-lg transition-all flex items-center justify-center gap-1 ${activeTab === 'faq' ? 'bg-orange-500 shadow-lg' : 'hover:bg-white/5 text-white/50'}`}
                        >
                            <Star size={14} />
                            سوالات متداول
                        </button>
                    </div>
                    <div className="relative">
                        <Search className="absolute right-3 top-1/2 -translate-y-1/2 text-white/30" size={16} />
                        <input 
                            value={searchQuery}
                            onChange={(e) => setSearchQuery(e.target.value)}
                            placeholder="جستجو در سوالات..."
                            className="w-full bg-white/5 border border-white/10 rounded-xl py-2.5 pr-10 pl-4 text-sm focus:outline-none focus:border-blue-500 transition-colors"
                        />
                    </div>
                </div>
                <div className="flex-1 overflow-y-auto p-2 space-y-2">
                    <button 
                        onClick={() => setShowNewPost(true)}
                        className="w-full p-3 mb-2 flex items-center justify-center gap-2 bg-blue-600/10 hover:bg-blue-600/20 border border-blue-500/30 text-blue-300 rounded-xl transition-all"
                    >
                        <Plus size={18} />
                        <span className="font-bold text-sm">پرسش سوال جدید</span>
                    </button>
                    {(activeTab === 'faq' ? faqPosts : filteredPosts).map(post => (
                        <div 
                            key={post.id}
                            onClick={() => setSelectedPost(post)}
                            className={`p-4 rounded-xl cursor-pointer transition-all border text-right group ${selectedPost?.id === post.id ? 'bg-white/10 border-blue-500/50' : 'bg-white/5 border-transparent hover:bg-white/10'}`}
                        >
                            <h3 className="font-bold text-sm mb-1 line-clamp-1 group-hover:text-blue-300 transition-colors">{post.title}</h3>
                            <p className="text-xs text-white/50 mb-3 line-clamp-2">{post.content}</p>
                            <div className="flex justify-between items-center text-[10px] opacity-60">
                                <span>{post.author}</span>
                                <div className="flex gap-3">
                                    <span className="flex items-center gap-1"><MessageCircle size={10} /> {post.comments.length}</span>
                                    <span className="flex items-center gap-1"><Heart size={10} /> {post.likes}</span>
                                </div>
                            </div>
                        </div>
                    ))}
                </div>
            </div>
            <div className={`flex-1 flex flex-col bg-[#0b1120] relative ${selectedPost ? 'flex' : 'hidden md:flex'}`}>
                {selectedPost ? (
                    <>
                        <div className="p-4 border-b border-white/10 flex items-center gap-3 bg-white/5">
                            <button onClick={() => setSelectedPost(null)} className="md:hidden p-2 hover:bg-white/10 rounded-full">
                                <ArrowRight size={20} />
                            </button>
                            <div className="flex-1">
                                <h2 className="text-lg font-bold flex items-center gap-2">
                                    {selectedPost.title}
                                    {activeTab === 'faq' && <span className="text-[10px] bg-orange-500/20 text-orange-400 px-2 py-0.5 rounded-full">FAQ</span>}
                                </h2>
                                <div className="flex gap-2 text-xs opacity-50 mt-1">
                                    <span>توسط {selectedPost.author}</span>
                                    <span>•</span>
                                    <span>{selectedPost.date}</span>
                                </div>
                            </div>
                            <button 
                                onClick={() => toggleLikePost(selectedPost.id)}
                                className={`flex items-center gap-1 px-3 py-1.5 rounded-full transition-all ${selectedPost.isLiked ? 'bg-red-500/20 text-red-400' : 'bg-white/5 text-white/50 hover:bg-white/10'}`}
                            >
                                <Heart size={16} className={selectedPost.isLiked ? 'fill-current' : ''} />
                                <span className="text-sm">{selectedPost.likes}</span>
                            </button>
                        </div>
                        <div className="flex-1 overflow-y-auto p-6 space-y-6">
                            <div className="flex gap-4">
                                <div className="w-10 h-10 rounded-full bg-blue-600 flex items-center justify-center shrink-0 shadow-lg shadow-blue-600/20">
                                    <span className="font-bold text-lg text-white">؟</span>
                                </div>
                                <div className="flex-1 text-right">
                                    <div className="bg-blue-600/10 border border-blue-500/20 rounded-2xl rounded-tr-none p-4 text-sm leading-7">
                                        {selectedPost.content}
                                    </div>
                                </div>
                            </div>
                            {selectedPost.comments.length > 0 && (
                                <div className="flex items-center gap-4 opacity-30">
                                    <div className="h-px bg-white flex-1"></div>
                                    <span className="text-xs">پاسخ‌ها</span>
                                    <div className="h-px bg-white flex-1"></div>
                                </div>
                            )}
                            {selectedPost.comments.map(comment => {
                                const isTopAnswer = comment.likes > 10;
                                return (
                                    <div key={comment.id} className="flex gap-4 flex-row-reverse">
                                        <div className="w-10 h-10 rounded-full bg-purple-600 flex items-center justify-center shrink-0">
                                            <User size={20} />
                                        </div>
                                        <div className="flex-1 flex flex-col items-end">
                                            <div className={`relative max-w-[90%] rounded-2xl rounded-tl-none p-4 text-sm leading-7 ${isTopAnswer ? 'bg-green-600/20 border border-green-500/40' : 'bg-white/10 border border-white/5'}`}>
                                                {isTopAnswer && (
                                                    <div className="absolute -top-3 right-4 bg-green-500 text-white text-[10px] px-2 py-0.5 rounded-full flex items-center gap-1 shadow-lg">
                                                        <Flame size={10} className="fill-current" />
                                                        پاسخ محبوب
                                                    </div>
                                                )}
                                                <p className="mb-2">{comment.content}</p>
                                                <div className="flex items-center justify-between gap-4 mt-2 pt-2 border-t border-white/5 opacity-60 text-xs">
                                                    <span>{comment.author}</span>
                                                    <button 
                                                        onClick={() => toggleLikeComment(selectedPost.id, comment.id)}
                                                        className={`flex items-center gap-1 hover:text-white transition-colors ${comment.isLiked ? 'text-red-400' : ''}`}
                                                    >
                                                        <ThumbsUp size={12} />
                                                        {comment.likes}
                                                    </button>
                                                </div>
                                            </div>
                                        </div>
                                    </div>
                                );
                            })}
                        </div>
                        <div className="p-4 bg-white/5 border-t border-white/10">
                            <div className="relative">
                                <input 
                                    value={commentInput}
                                    onChange={(e) => setCommentInput(e.target.value)}
                                    placeholder="پاسخ خود را بنویسید..."
                                    className="w-full bg-[#0f172a] border border-white/20 rounded-xl py-3 pr-4 pl-12 text-sm focus:outline-none focus:border-blue-500 transition-colors"
                                    onKeyDown={(e) => e.key === 'Enter' && handleAddComment()}
                                />
                                <button 
                                    onClick={handleAddComment}
                                    className="absolute left-2 top-1/2 -translate-y-1/2 p-1.5 bg-blue-600 hover:bg-blue-500 rounded-lg text-white transition-colors"
                                >
                                    <Send size={16} />
                                </button>
                            </div>
                        </div>
                    </>
                ) : (
                    <div className="flex-1 flex flex-col items-center justify-center text-center opacity-40 p-8">
                        <MessageCircle size={64} className="mb-4 text-blue-400" />
                        <h3 className="text-xl font-bold mb-2">به انجمن خوش آمدید</h3>
                        <p className="text-sm max-w-xs">یک گفتگو را انتخاب کنید تا جزئیات آن را ببینید یا سوال جدیدی مطرح کنید.</p>
                    </div>
                )}
            </div>
        </div>
        {showNewPost && (
            <div className="absolute inset-0 z-50 bg-slate-900/95 flex items-center justify-center p-4 backdrop-blur-sm animate-in zoom-in-95">
                <div className="bg-[#1e293b] w-full max-w-md p-6 rounded-2xl border border-white/20 shadow-2xl">
                    <h3 className="text-xl font-bold mb-4">طرح سوال جدید</h3>
                    <div className="space-y-4">
                        <input 
                            value={newTitle}
                            onChange={(e) => setNewTitle(e.target.value)}
                            placeholder="عنوان سوال"
                            className="w-full bg-black/20 border border-white/10 rounded-xl px-4 py-2 text-sm focus:outline-none focus:border-blue-500"
                        />
                        <input 
                            value={newAuthor}
                            onChange={(e) => setNewAuthor(e.target.value)}
                            placeholder="نام شما"
                            className="w-full bg-black/20 border border-white/10 rounded-xl px-4 py-2 text-sm focus:outline-none focus:border-blue-500"
                        />
                        <textarea 
                            value={newContent}
                            onChange={(e) => setNewContent(e.target.value)}
                            placeholder="توضیحات..."
                            rows={4}
                            className="w-full bg-black/20 border border-white/10 rounded-xl px-4 py-2 text-sm focus:outline-none focus:border-blue-500 resize-none"
                        />
                        <div className="flex gap-2 pt-2">
                            <button onClick={handleCreatePost} className="flex-1 bg-blue-600 hover:bg-blue-500 py-2 rounded-xl font-bold text-sm">ارسال</button>
                            <button onClick={() => setShowNewPost(false)} className="flex-1 bg-white/10 hover:bg-white/20 py-2 rounded-xl font-bold text-sm">انصراف</button>
                        </div>
                    </div>
                </div>
            </div>
        )}
      </div>
    </div>
  );
};

export default CommunityForum;
