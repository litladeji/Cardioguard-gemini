import { useState, useEffect, useRef } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '../ui/card';
import { Button } from '../ui/button';
import { Input } from '../ui/input';
import { Badge } from '../ui/badge';
import { 
  MessageSquare, 
  Send, 
  Phone, 
  User,
  Bot,
  Clock,
  CheckCircle2
} from 'lucide-react';
import { toast } from 'sonner@2.0.3';
import { projectId, publicAnonKey } from '../../utils/supabase/info';
import { config } from '../../utils/config';
import { getMockMessages, sendMockMessage } from '../../utils/mockData';

interface Message {
  id: string;
  sender: 'patient' | 'care-team' | 'system';
  senderName: string;
  content: string;
  timestamp: string;
  read: boolean;
}

interface PatientMessagingProps {
  patientId: string;
  patientName: string;
}

export function PatientMessaging({ patientId, patientName }: PatientMessagingProps) {
  const [messages, setMessages] = useState<Message[]>([]);
  const [newMessage, setNewMessage] = useState('');
  const [sending, setSending] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  
  useEffect(() => {
    fetchMessages();
    // Poll for new messages every 30 seconds
    const interval = setInterval(fetchMessages, 30000);
    return () => clearInterval(interval);
  }, [patientId]);
  
  useEffect(() => {
    scrollToBottom();
  }, [messages]);
  
  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };
  
  const fetchMessages = async () => {
    try {
      // Use mock data in demo mode
      if (config.useMockData) {
        const mockMessages = getMockMessages(patientId);
        setMessages(mockMessages);
        return;
      }

      const response = await fetch(
        `https://${projectId}.supabase.co/functions/v1/make-server-c21253d3/messages/${patientId}`,
        {
          headers: { 'Authorization': `Bearer ${publicAnonKey}` }
        }
      );
      
      if (response.ok) {
        const data = await response.json();
        setMessages(data.messages || []);
      }
    } catch (error) {
      console.error('Error fetching messages:', error);
    }
  };
  
  const handleSend = async () => {
    if (!newMessage.trim()) return;
    
    setSending(true);
    try {
      // Use mock data in demo mode
      if (config.useMockData) {
        const sentMessage = sendMockMessage(patientId, newMessage, patientName);
        setNewMessage('');
        fetchMessages();
        toast.success('Message sent to care team');
        
        // Refresh messages after a delay to show auto-response
        setTimeout(() => {
          fetchMessages();
        }, 4000);
      } else {
        const response = await fetch(
          `https://${projectId}.supabase.co/functions/v1/make-server-c21253d3/messages/${patientId}`,
          {
            method: 'POST',
            headers: {
              'Authorization': `Bearer ${publicAnonKey}`,
              'Content-Type': 'application/json'
            },
            body: JSON.stringify({
              content: newMessage,
              sender: 'patient',
              senderName: patientName
            })
          }
        );
        
        if (response.ok) {
          setNewMessage('');
          fetchMessages();
          toast.success('Message sent to care team');
        } else {
          throw new Error('Failed to send message');
        }
      }
    } catch (error) {
      console.error('Error sending message:', error);
      toast.error('Failed to send message');
    } finally {
      setSending(false);
    }
  };
  
  const handleCallCareTeam = () => {
    toast.info('Calling CardioGuard Care Team: 1-800-CARDIO-1');
  };
  
  const quickReplies = [
    "I'm feeling good today",
    "I have a question about my medication",
    "I need to schedule an appointment",
    "I'm experiencing some symptoms"
  ];
  
  const handleQuickReply = (reply: string) => {
    setNewMessage(reply);
  };
  
  return (
    <Card className="border-0 shadow-xl bg-white h-[600px] flex flex-col">
      <CardHeader className="border-b">
        <div className="flex items-center justify-between">
          <CardTitle className="flex items-center gap-2">
            <MessageSquare className="w-5 h-5 text-blue-600" />
            Care Team Messages
          </CardTitle>
          <Button
            onClick={handleCallCareTeam}
            variant="outline"
            size="sm"
            className="gap-2"
          >
            <Phone className="w-4 h-4" />
            Call Care Team
          </Button>
        </div>
      </CardHeader>
      
      <CardContent className="flex-1 flex flex-col p-0">
        {/* Messages Area */}
        <div className="flex-1 overflow-y-auto p-4 space-y-4">
          {messages.length === 0 ? (
            <div className="text-center py-12 text-gray-500">
              <MessageSquare className="w-12 h-12 mx-auto mb-3 text-gray-400" />
              <p>No messages yet</p>
              <p className="text-sm mt-1">Send a message to your care team</p>
            </div>
          ) : (
            messages.map((message) => (
              <div
                key={message.id}
                className={`flex ${message.sender === 'patient' ? 'justify-end' : 'justify-start'}`}
              >
                <div
                  className={`max-w-[80%] ${
                    message.sender === 'patient'
                      ? 'bg-gradient-to-r from-blue-600 to-indigo-600 text-white'
                      : message.sender === 'system'
                      ? 'bg-gray-100 text-gray-800'
                      : 'bg-gradient-to-r from-purple-100 to-pink-100 text-purple-900'
                  } rounded-2xl p-4 shadow-md`}
                >
                  {/* Sender Info */}
                  <div className="flex items-center gap-2 mb-2">
                    {message.sender === 'patient' ? (
                      <User className="w-4 h-4" />
                    ) : message.sender === 'system' ? (
                      <Bot className="w-4 h-4" />
                    ) : (
                      <div className="p-1 bg-purple-600 rounded-full">
                        <User className="w-3 h-3 text-white" />
                      </div>
                    )}
                    <span className={`text-xs ${
                      message.sender === 'patient' ? 'text-blue-100' : 'text-gray-600'
                    }`}>
                      {message.senderName}
                    </span>
                  </div>
                  
                  {/* Message Content */}
                  <p className="text-sm mb-2">{message.content}</p>
                  
                  {/* Timestamp */}
                  <div className="flex items-center justify-end gap-1 text-xs opacity-75">
                    <Clock className="w-3 h-3" />
                    <span>{new Date(message.timestamp).toLocaleTimeString([], { 
                      hour: '2-digit', 
                      minute: '2-digit' 
                    })}</span>
                    {message.sender === 'patient' && message.read && (
                      <CheckCircle2 className="w-3 h-3 ml-1" />
                    )}
                  </div>
                </div>
              </div>
            ))
          )}
          <div ref={messagesEndRef} />
        </div>
        
        {/* Quick Replies */}
        <div className="px-4 py-2 border-t bg-gray-50">
          <p className="text-xs text-gray-600 mb-2">Quick replies:</p>
          <div className="flex flex-wrap gap-2">
            {quickReplies.map((reply, idx) => (
              <Button
                key={idx}
                onClick={() => handleQuickReply(reply)}
                variant="outline"
                size="sm"
                className="text-xs"
              >
                {reply}
              </Button>
            ))}
          </div>
        </div>
        
        {/* Input Area */}
        <div className="p-4 border-t bg-white">
          <div className="flex gap-2">
            <Input
              placeholder="Type your message..."
              value={newMessage}
              onChange={(e) => setNewMessage(e.target.value)}
              onKeyPress={(e) => e.key === 'Enter' && handleSend()}
              className="flex-1"
            />
            <Button
              onClick={handleSend}
              disabled={sending || !newMessage.trim()}
              className="bg-gradient-to-r from-blue-600 to-indigo-600"
            >
              {sending ? (
                <Clock className="w-4 h-4 animate-spin" />
              ) : (
                <>
                  <Send className="w-4 h-4 mr-2" />
                  Send
                </>
              )}
            </Button>
          </div>
          
          <p className="text-xs text-gray-500 mt-2 text-center">
            Response time: Usually within 2 hours during business hours
          </p>
        </div>
      </CardContent>
    </Card>
  );
}
