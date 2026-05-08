import { useEffect, useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { chatsAPI } from '../services/api';
import Navbar from '../components/Navbar';
import toast from 'react-hot-toast';
import { MessageSquare, Send, User } from 'lucide-react';

const Chat = () => {
  const { user } = useAuth();
  const [threads, setThreads] = useState([]);
  const [activeThread, setActiveThread] = useState(null);
  const [messages, setMessages] = useState([]);
  const [loadingThreads, setLoadingThreads] = useState(true);
  const [loadingMessages, setLoadingMessages] = useState(false);
  const [messageText, setMessageText] = useState('');
  const [sending, setSending] = useState(false);

  useEffect(() => {
    fetchThreads();
  }, []);

  useEffect(() => {
    if (!activeThread) return;
    fetchMessages(activeThread._id);
  }, [activeThread]);

  useEffect(() => {
    if (!activeThread) return;
    const interval = setInterval(() => {
      fetchMessages(activeThread._id, true);
    }, 5000);
    return () => clearInterval(interval);
  }, [activeThread]);

  const fetchThreads = async () => {
    try {
      setLoadingThreads(true);
      const response = await chatsAPI.getThreads();
      const list = response.data.threads || [];
      setThreads(list);
      if (!activeThread && list.length > 0) {
        setActiveThread(list[0]);
      }
    } catch (error) {
      console.error('Error fetching chat threads:', error);
      toast.error('Failed to load chats');
    } finally {
      setLoadingThreads(false);
    }
  };

  const fetchMessages = async (threadId, silent = false) => {
    try {
      if (!silent) setLoadingMessages(true);
      const response = await chatsAPI.getMessages(threadId);
      setMessages(response.data.messages || []);
    } catch (error) {
      console.error('Error fetching chat messages:', error);
      if (!silent) toast.error('Failed to load messages');
    } finally {
      if (!silent) setLoadingMessages(false);
    }
  };

  const getOtherParty = (thread) => {
    if (!thread) return null;
    return user?.role === 'patient' ? thread.doctorId : thread.patientId;
  };

  const handleSendMessage = async () => {
    const trimmed = messageText.trim();
    if (!trimmed || !activeThread) return;

    setSending(true);
    try {
      const response = await chatsAPI.sendMessage(activeThread._id, { message: trimmed });
      const newMessage = response.data.message;
      setMessages((prev) => [...prev, newMessage]);
      setMessageText('');
      setThreads((prev) =>
        prev.map((thread) =>
          thread._id === activeThread._id
            ? { ...thread, lastMessage: newMessage.message, lastMessageAt: newMessage.createdAt }
            : thread
        )
      );
    } catch (error) {
      console.error('Error sending message:', error);
      toast.error(error.response?.data?.error || 'Failed to send message');
    } finally {
      setSending(false);
    }
  };

  const formatTimestamp = (value) => {
    if (!value) return '';
    return new Date(value).toLocaleString();
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 via-sky-50 to-white">
      <Navbar />

      <main className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="mb-6">
          <h1 className="text-2xl font-bold text-gray-900">Chat</h1>
          <p className="text-gray-600 mt-1">Message your doctor or patient after approval.</p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="bg-white rounded-xl shadow-sm border border-gray-100">
            <div className="p-4 border-b border-gray-100 flex items-center gap-2">
              <MessageSquare className="text-primary-600" size={18} />
              <h2 className="text-sm font-semibold text-gray-900">Active Chats</h2>
            </div>
            {loadingThreads ? (
              <div className="p-6 flex items-center justify-center">
                <div className="spinner"></div>
              </div>
            ) : threads.length === 0 ? (
              <div className="p-6 text-sm text-gray-500">No active chats yet.</div>
            ) : (
              <div className="divide-y divide-gray-100">
                {threads.map((thread) => {
                  const otherParty = getOtherParty(thread);
                  const isActive = activeThread?._id === thread._id;
                  return (
                    <button
                      key={thread._id}
                      onClick={() => setActiveThread(thread)}
                      className={`w-full text-left p-4 hover:bg-gradient-to-br from-blue-50 via-sky-50 to-white ${
                        isActive ? 'bg-gradient-to-br from-blue-50 via-sky-50 to-white' : ''
                      }`}
                    >
                      <div className="flex items-center gap-3">
                        <div className="w-10 h-10 bg-primary-100 rounded-full flex items-center justify-center">
                          <User className="text-primary-600" size={18} />
                        </div>
                        <div className="flex-1">
                          <p className="font-medium text-gray-900">
                            {user?.role === 'patient' ? `Dr. ${otherParty?.name || 'Unknown'}` : otherParty?.name || 'Unknown'}
                          </p>
                          <p className="text-xs text-gray-500 truncate">
                            {thread.lastMessage || 'No messages yet'}
                          </p>
                        </div>
                        <div className="text-xs text-gray-400">
                          {thread.lastMessageAt ? new Date(thread.lastMessageAt).toLocaleDateString() : ''}
                        </div>
                      </div>
                    </button>
                  );
                })}
              </div>
            )}
          </div>

          <div className="lg:col-span-2 bg-white rounded-xl shadow-sm border border-gray-100 flex flex-col">
            <div className="p-4 border-b border-gray-100">
              {activeThread ? (
                <div>
                  <h2 className="text-lg font-semibold text-gray-900">
                    {user?.role === 'patient'
                      ? `Dr. ${getOtherParty(activeThread)?.name || 'Unknown'}`
                      : getOtherParty(activeThread)?.name || 'Unknown'}
                  </h2>
                  <p className="text-xs text-gray-500">
                    {getOtherParty(activeThread)?.specialization || getOtherParty(activeThread)?.email || ''}
                  </p>
                </div>
              ) : (
                <p className="text-sm text-gray-500">Select a chat to start messaging.</p>
              )}
            </div>

            <div className="flex-1 overflow-y-auto p-4 space-y-3">
              {loadingMessages ? (
                <div className="flex items-center justify-center h-40">
                  <div className="spinner"></div>
                </div>
              ) : activeThread && messages.length === 0 ? (
                <p className="text-sm text-gray-500">No messages yet. Say hello!</p>
              ) : (
                messages.map((message) => {
                  const isMine = message.senderId?._id === user?._id;
                  return (
                    <div key={message._id} className={`flex ${isMine ? 'justify-end' : 'justify-start'}`}>
                      <div
                        className={`max-w-xs sm:max-w-md px-4 py-2 rounded-xl text-sm ${
                          isMine ? 'bg-primary-600 text-white' : 'bg-gray-100 text-gray-800'
                        }`}
                      >
                        <p>{message.message}</p>
                        <p className={`text-[10px] mt-1 ${isMine ? 'text-primary-100' : 'text-gray-400'}`}>
                          {formatTimestamp(message.createdAt)}
                        </p>
                      </div>
                    </div>
                  );
                })
              )}
            </div>

            <div className="p-4 border-t border-gray-100">
              <div className="flex items-center gap-2">
                <input
                  type="text"
                  value={messageText}
                  onChange={(e) => setMessageText(e.target.value)}
                  placeholder="Type a message..."
                  className="input-field flex-1"
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      e.preventDefault();
                      handleSendMessage();
                    }
                  }}
                  disabled={!activeThread || sending}
                />
                <button
                  onClick={handleSendMessage}
                  disabled={!activeThread || sending}
                  className="btn-primary flex items-center justify-center px-4"
                >
                  {sending ? <div className="spinner"></div> : <Send size={18} />}
                </button>
              </div>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
};

export default Chat;
