"use client"
import React, { useState, useEffect } from 'react';
import { QueryClient, QueryClientProvider, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { create } from 'zustand';
import { Plus, Trash2, Circle, CheckCircle2, Sparkles, Star } from 'lucide-react';

// Zustand store for UI state
const useUIStore = create((set) => ({
  filter: 'all',
  setFilter: (filter) => set({ filter }),
  isAddingTodo: false,
  setIsAddingTodo: (isAdding) => set({ isAddingTodo: isAdding }),
}));


const todosAPI = {
  fetchTodos: async () => {
    await new Promise(resolve => setTimeout(resolve, 300));
    const stored = JSON.parse(localStorage.getItem('todos') || '[]');
    return stored.length ? stored : [
      { id: 1, text: 'Welcome to your Todo App!', completed: false, createdAt: Date.now() },
      { id: 2, text: 'Click the + button to add new tasks', completed: false, createdAt: Date.now() },
      { id: 3, text: 'Click on a task to mark it complete', completed: true, createdAt: Date.now() - 1000 },
    ];
  },
  addTodo: async (text) => {
    await new Promise(resolve => setTimeout(resolve, 200));
    const todos = JSON.parse(localStorage.getItem('todos') || '[]');
    const newTodo = { id: Date.now(), text, completed: false, createdAt: Date.now() };
    const updated = [...todos, newTodo];
    localStorage.setItem('todos', JSON.stringify(updated));
    return newTodo;
  },
  toggleTodo: async (id) => {
    await new Promise(resolve => setTimeout(resolve, 200));
    const todos = JSON.parse(localStorage.getItem('todos') || '[]');
    const updated = todos.map(todo => 
      todo.id === id ? { ...todo, completed: !todo.completed } : todo
    );
    localStorage.setItem('todos', JSON.stringify(updated));
    return updated.find(todo => todo.id === id);
  },
  deleteTodo: async (id) => {
    await new Promise(resolve => setTimeout(resolve, 200));
    const todos = JSON.parse(localStorage.getItem('todos') || '[]');
    const updated = todos.filter(todo => todo.id !== id);
    localStorage.setItem('todos', JSON.stringify(updated));
    return id;
  },
};


const FloatingParticles = () => {
  return (
    <div className="fixed inset-0 pointer-events-none overflow-hidden">
      {[...Array(20)].map((_, i) => (
        <div
          key={i}
          className="absolute w-2 h-2 bg-gradient-to-r from-indigo-400 to-purple-400 rounded-full opacity-20"
          style={{
            left: `${Math.random() * 100}%`,
            top: `${Math.random() * 100}%`,
            animation: `float ${5 + Math.random() * 10}s ease-in-out infinite`,
            animationDelay: `${Math.random() * 5}s`,
          }}
        />
      ))}
    </div>
  );
};


const TodoItem = ({ todo, index }) => {
  const queryClient = useQueryClient();
  const [isDeleting, setIsDeleting] = useState(false);
  const [isToggling, setIsToggling] = useState(false);
  const [showConfetti, setShowConfetti] = useState(false);

  const toggleMutation = useMutation({
    mutationFn: todosAPI.toggleTodo,
    onMutate: () => setIsToggling(true),
    onSuccess: (data) => {
      if (data.completed) {
        setShowConfetti(true);
        setTimeout(() => setShowConfetti(false), 1000);
      }
      setTimeout(() => {
        queryClient.invalidateQueries(['todos']);
        setIsToggling(false);
      }, 300);
    },
  });

  const deleteMutation = useMutation({
    mutationFn: todosAPI.deleteTodo,
    onMutate: () => setIsDeleting(true),
    onSuccess: () => {
      setTimeout(() => {
        queryClient.invalidateQueries(['todos']);
      }, 400);
    },
  });

  return (
    <div
      className={`group relative flex items-start sm:items-center gap-3 p-3 sm:p-4 bg-white/80 backdrop-blur-sm rounded-2xl shadow-sm hover:shadow-2xl transition-all duration-500 border border-white/20 overflow-hidden ${
        isDeleting ? 'animate-slideOutLeft' : 'animate-slideInRight'
      } ${isToggling ? 'scale-105' : 'scale-100'}`}
      style={{ 
        animationDelay: `${index * 80}ms`,
        animationFillMode: 'both'
      }}
    >
      
      <div className="absolute inset-0 bg-gradient-to-r from-indigo-50/0 via-purple-50/50 to-pink-50/0 opacity-0 group-hover:opacity-100 transition-opacity duration-500" />
      
      
      {showConfetti && (
        <div className="absolute inset-0 pointer-events-none">
          {[...Array(12)].map((_, i) => (
            <Star
              key={i}
              className="absolute text-yellow-400 animate-confetti"
              style={{
                left: '50%',
                top: '50%',
                fontSize: '12px',
                animationDelay: `${i * 50}ms`,
                transform: `rotate(${i * 30}deg) translateY(0)`,
              }}
            />
          ))}
        </div>
      )}
      
      <button
        onClick={() => toggleMutation.mutate(todo.id)}
        className="relative flex-shrink-0 transition-all duration-500 hover:scale-125 active:scale-95 mt-0.5 sm:mt-0 z-10"
      >
        <div className={`absolute inset-0 rounded-full ${todo.completed ? 'animate-ping-slow bg-emerald-400' : ''}`} />
        {todo.completed ? (
          <CheckCircle2 className="relative w-5 h-5 sm:w-6 sm:h-6 text-emerald-500 drop-shadow-lg animate-bounce-in" />
        ) : (
          <Circle className="relative w-5 h-5 sm:w-6 sm:h-6 text-gray-300 hover:text-indigo-400 transition-colors duration-300" />
        )}
      </button>
      
      <span
        className={`relative flex-1 text-sm sm:text-base text-gray-800 transition-all duration-500 break-words z-10 ${
          todo.completed ? 'line-through text-gray-400 opacity-60' : ''
        }`}
      >
        {todo.text}
      </span>
      
      <button
        onClick={() => deleteMutation.mutate(todo.id)}
        className="relative flex-shrink-0 opacity-50 sm:opacity-0 group-hover:opacity-100 transition-all duration-300 text-rose-400 hover:text-rose-600 hover:scale-125 hover:rotate-12 active:scale-95 transform z-10"
      >
        <Trash2 className="w-4 h-4 sm:w-5 sm:h-5" />
      </button>
    </div>
  );
};


const AddTodoForm = () => {
  const [text, setText] = useState('');
  const [shake, setShake] = useState(false);
  const { isAddingTodo, setIsAddingTodo } = useUIStore();
  const queryClient = useQueryClient();

  const addMutation = useMutation({
    mutationFn: todosAPI.addTodo,
    onSuccess: () => {
      queryClient.invalidateQueries(['todos']);
      setText('');
      setIsAddingTodo(false);
    },
  });

  const handleSubmit = () => {
    if (text.trim()) {
      addMutation.mutate(text.trim());
    } else {
      setShake(true);
      setTimeout(() => setShake(false), 500);
    }
  };

  const handleKeyPress = (e) => {
    if (e.key === 'Enter') {
      handleSubmit();
    }
  };

  if (!isAddingTodo) {
    return (
      <button
        onClick={() => setIsAddingTodo(true)}
        className="relative flex items-center justify-center gap-2 w-full p-4 sm:p-5 bg-gradient-to-r from-indigo-500 via-purple-500 to-pink-500 text-white rounded-2xl shadow-lg hover:shadow-2xl transition-all duration-500 hover:scale-105 active:scale-95 group overflow-hidden"
      >
        <div className="absolute inset-0 bg-gradient-to-r from-pink-500 via-purple-500 to-indigo-500 opacity-0 group-hover:opacity-100 transition-opacity duration-500" />
        <Plus className="relative w-5 h-5 sm:w-6 sm:h-6 transition-transform group-hover:rotate-180 duration-500" />
        <span className="relative font-semibold text-sm sm:text-base">Add New Task</span>
        <Sparkles className="relative w-4 h-4 sm:w-5 sm:h-5 opacity-70 animate-pulse-slow" />
      </button>
    );
  }

  return (
    <div className={`flex flex-col sm:flex-row gap-2 animate-slideDown ${shake ? 'animate-shake' : ''}`}>
      <input
        type="text"
        value={text}
        onChange={(e) => setText(e.target.value)}
        onKeyPress={handleKeyPress}
        placeholder="What needs to be done?"
        autoFocus
        className="flex-1 px-4 py-3 sm:py-3.5 text-sm sm:text-base border-2 border-indigo-200 rounded-2xl focus:outline-none focus:border-indigo-500 focus:ring-4 focus:ring-indigo-100 transition-all duration-300 bg-white/80 backdrop-blur-sm focus:scale-105"
      />
      <div className="flex gap-2">
        <button
          onClick={handleSubmit}
          disabled={addMutation.isPending}
          className="flex-1 sm:flex-none px-6 py-3 bg-gradient-to-r from-indigo-500 to-purple-600 text-white rounded-2xl hover:shadow-lg disabled:from-gray-300 disabled:to-gray-400 disabled:cursor-not-allowed transition-all duration-300 font-semibold text-sm sm:text-base hover:scale-110 active:scale-95"
        >
          {addMutation.isPending ? (
            <span className="flex items-center gap-2">
              <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
              Adding...
            </span>
          ) : (
            'Add'
          )}
        </button>
        <button
          onClick={() => setIsAddingTodo(false)}
          className="flex-1 sm:flex-none px-6 py-3 bg-white/80 backdrop-blur-sm text-gray-700 rounded-2xl hover:bg-gray-100 transition-all duration-300 font-semibold text-sm sm:text-base border-2 border-gray-200 hover:scale-110 active:scale-95"
        >
          Cancel
        </button>
      </div>
    </div>
  );
};

const StatCard = ({ stat, idx }) => {
  const [isHovered, setIsHovered] = useState(false);

  return (
    <div
      onMouseEnter={() => setIsHovered(true)}
      onMouseLeave={() => setIsHovered(false)}
      className={`relative bg-gradient-to-br ${stat.bgColor} rounded-2xl p-3 sm:p-5 shadow-md text-center transform hover:scale-110 active:scale-95 transition-all duration-500 border border-white/50 overflow-hidden cursor-pointer`}
      style={{ 
        animation: 'popIn 0.6s cubic-bezier(0.68, -0.55, 0.265, 1.55) forwards',
        animationDelay: `${idx * 150}ms`,
        opacity: 0
      }}
    >
      <div className={`absolute inset-0 bg-gradient-to-br from-white/50 to-transparent opacity-0 transition-opacity duration-500 ${isHovered ? 'opacity-100' : ''}`} />
      <div className={`text-2xl sm:text-3xl md:text-4xl font-bold bg-gradient-to-r ${stat.color} bg-clip-text text-transparent transition-all duration-500 ${isHovered ? 'scale-125' : 'scale-100'}`}>
        {stat.value}
      </div>
      <div className="text-xs sm:text-sm text-gray-600 mt-1 font-medium">{stat.label}</div>
    </div>
  );
};


const TodoApp = () => {
  const { filter, setFilter } = useUIStore();
  const { data: todos = [], isLoading } = useQuery({
    queryKey: ['todos'],
    queryFn: todosAPI.fetchTodos,
  });

  const filteredTodos = todos.filter(todo => {
    if (filter === 'active') return !todo.completed;
    if (filter === 'completed') return todo.completed;
    return true;
  });

  const stats = {
    total: todos.length,
    active: todos.filter(t => !t.completed).length,
    completed: todos.filter(t => t.completed).length,
  };

  const statData = [
    { label: 'Total', value: stats.total, color: 'from-indigo-500 to-indigo-600', bgColor: 'from-indigo-50 to-indigo-100' },
    { label: 'Active', value: stats.active, color: 'from-amber-500 to-orange-600', bgColor: 'from-amber-50 to-orange-100' },
    { label: 'Done', value: stats.completed, color: 'from-emerald-500 to-green-600', bgColor: 'from-emerald-50 to-green-100' },
  ];

  return (
    <div className="min-h-screen bg-gradient-to-br from-indigo-100 via-purple-50 to-pink-100 py-4 sm:py-8 px-3 sm:px-4 md:px-6 relative">
      <FloatingParticles />
      
      <div className="max-w-4xl mx-auto relative z-10">
        {/* Header */}
        <div className="text-center mb-6 sm:mb-10 animate-fadeInDown">
          <div className="inline-flex items-center gap-2 sm:gap-3 mb-3 sm:mb-4">
            <Sparkles className="w-8 h-8 sm:w-10 sm:h-10 text-indigo-500 animate-spin-slow" />
            <h1 className="text-4xl sm:text-5xl md:text-6xl font-bold bg-gradient-to-r from-indigo-600 via-purple-600 to-pink-600 bg-clip-text text-transparent animate-gradient">
              Todo
            </h1>
            <Sparkles className="w-8 h-8 sm:w-10 sm:h-10 text-pink-500 animate-spin-slow-reverse" />
          </div>
          <p className="text-gray-600 text-sm sm:text-base md:text-lg font-medium animate-fadeIn" style={{ animationDelay: '200ms' }}>
            Stay organized, achieve more ✨
          </p>
        </div>

        {/* Stats */}
        <div className="grid grid-cols-3 gap-2 sm:gap-4 mb-4 sm:mb-6">
          {statData.map((stat, idx) => (
            <StatCard key={stat.label} stat={stat} idx={idx} />
          ))}
        </div>

        {/* Filter Buttons */}
        <div className="flex gap-2 mb-4 sm:mb-6 overflow-x-auto pb-1 animate-fadeInUp" style={{ animationDelay: '400ms' }}>
          {['all', 'active', 'completed'].map((f, idx) => (
            <button
              key={f}
              onClick={() => setFilter(f)}
              className={`relative flex-1 sm:flex-none px-4 sm:px-6 py-2.5 sm:py-3 rounded-xl sm:rounded-2xl font-semibold transition-all duration-500 capitalize text-sm sm:text-base whitespace-nowrap overflow-hidden ${
                filter === f
                  ? 'bg-gradient-to-r from-indigo-500 via-purple-500 to-pink-500 text-white shadow-lg scale-105 border-2 border-white'
                  : 'bg-white/80 backdrop-blur-sm text-gray-600 hover:bg-white hover:shadow-md shadow border-2 border-gray-100 hover:scale-105'
              }`}
              style={{ animationDelay: `${idx * 100}ms` }}
            >
              {filter === f && (
                <div className="absolute inset-0 bg-gradient-to-r from-pink-500 via-purple-500 to-indigo-500 animate-gradient-shift" />
              )}
              <span className="relative z-10">{f}</span>
            </button>
          ))}
        </div>

        {/* Add Todo Form */}
        <div className="mb-4 sm:mb-6 animate-fadeInUp" style={{ animationDelay: '600ms' }}>
          <AddTodoForm />
        </div>

        {/* Todo List */}
        <div className="space-y-2 sm:space-y-3">
          {isLoading ? (
            <div className="text-center py-12 sm:py-16 animate-fadeIn">
              <div className="inline-block w-10 h-10 sm:w-12 sm:h-12 border-4 border-indigo-500 border-t-transparent rounded-full animate-spin" />
              <p className="text-gray-500 mt-4 text-sm sm:text-base animate-pulse">Loading your tasks...</p>
            </div>
          ) : filteredTodos.length === 0 ? (
            <div className="text-center py-12 sm:py-16 text-gray-400 bg-white/50 backdrop-blur-sm rounded-3xl border-2 border-dashed border-gray-200 animate-fadeIn">
              <div className="text-4xl sm:text-6xl mb-4 animate-bounce-slow">📝</div>
              <p className="text-base sm:text-lg font-medium text-gray-600">No tasks found</p>
              <p className="text-xs sm:text-sm mt-2">Add a new task to get started!</p>
            </div>
          ) : (
            filteredTodos.map((todo, idx) => (
              <TodoItem key={todo.id} todo={todo} index={idx} />
            ))
          )}
        </div>

        {/* Footer */}
        <div className="text-center mt-8 sm:mt-12 text-xs sm:text-sm text-gray-500 animate-fadeIn" style={{ animationDelay: '800ms' }}>
          <p className="animate-pulse-slow">Made by Ali Praise using Next.js, Zustand & TanStack Query</p>
        </div>
      </div>

      <style>{`
        @keyframes fadeIn {
          from { opacity: 0; }
          to { opacity: 1; }
        }
        
        @keyframes fadeInDown {
          from {
            opacity: 0;
            transform: translateY(-30px);
          }
          to {
            opacity: 1;
            transform: translateY(0);
          }
        }
        
        @keyframes fadeInUp {
          from {
            opacity: 0;
            transform: translateY(30px);
          }
          to {
            opacity: 1;
            transform: translateY(0);
          }
        }
        
        @keyframes slideInRight {
          from {
            opacity: 0;
            transform: translateX(-50px) scale(0.8);
          }
          to {
            opacity: 1;
            transform: translateX(0) scale(1);
          }
        }
        
        @keyframes slideOutLeft {
          from {
            opacity: 1;
            transform: translateX(0) scale(1);
          }
          to {
            opacity: 0;
            transform: translateX(-100px) scale(0.8) rotateZ(-10deg);
          }
        }
        
        @keyframes slideDown {
          from {
            opacity: 0;
            transform: translateY(-30px) scale(0.95);
          }
          to {
            opacity: 1;
            transform: translateY(0) scale(1);
          }
        }
        
        @keyframes popIn {
          from {
            opacity: 0;
            transform: scale(0.5) rotateZ(-10deg);
          }
          to {
            opacity: 1;
            transform: scale(1) rotateZ(0);
          }
        }
        
        @keyframes bounce-in {
          0% { transform: scale(0); }
          50% { transform: scale(1.2); }
          100% { transform: scale(1); }
        }
        
        @keyframes confetti {
          0% {
            transform: translateY(0) scale(0) rotate(0deg);
            opacity: 1;
          }
          100% {
            transform: translateY(-100px) scale(1) rotate(720deg);
            opacity: 0;
          }
        }
        
        @keyframes shake {
          0%, 100% { transform: translateX(0); }
          25% { transform: translateX(-10px); }
          75% { transform: translateX(10px); }
        }
        
        @keyframes float {
          0%, 100% {
            transform: translateY(0) translateX(0);
          }
          50% {
            transform: translateY(-50px) translateX(20px);
          }
        }
        
        @keyframes gradient-shift {
          0% { transform: translateX(-100%); }
          100% { transform: translateX(100%); }
        }
        
        @keyframes ping-slow {
          0% {
            transform: scale(1);
            opacity: 1;
          }
          50% {
            transform: scale(1.5);
            opacity: 0.5;
          }
          100% {
            transform: scale(2);
            opacity: 0;
          }
        }
        
        .animate-fadeIn {
          animation: fadeIn 0.6s ease forwards;
        }
        
        .animate-fadeInDown {
          animation: fadeInDown 0.8s ease forwards;
        }
        
        .animate-fadeInUp {
          animation: fadeInUp 0.6s ease forwards;
        }
        
        .animate-slideDown {
          animation: slideDown 0.4s cubic-bezier(0.34, 1.56, 0.64, 1) forwards;
        }
        
        .animate-slideInRight {
          animation: slideInRight 0.5s cubic-bezier(0.34, 1.56, 0.64, 1) forwards;
        }
        
        .animate-slideOutLeft {
          animation: slideOutLeft 0.4s ease forwards;
        }
        
        .animate-bounce-in {
          animation: bounce-in 0.5s cubic-bezier(0.68, -0.55, 0.265, 1.55) forwards;
        }
        
        .animate-confetti {
          animation: confetti 1s ease-out forwards;
        }
        
        .animate-shake {
          animation: shake 0.5s ease;
        }
        
        .animate-gradient-shift {
          animation: gradient-shift 3s ease infinite;
        }
        
        .animate-pulse-slow {
          animation: pulse 3s cubic-bezier(0.4, 0, 0.6, 1) infinite;
        }
        
        .animate-bounce-slow {
          animation: bounce 2s infinite;
        }
        
        .animate-spin-slow {
          animation: spin 8s linear infinite;
        }
        
        .animate-spin-slow-reverse {
          animation: spin 8s linear infinite reverse;
        }
        
        .animate-ping-slow {
          animation: ping-slow 2s ease-out infinite;
        }
        
        @keyframes gradient {
          0%, 100% { background-position: 0% 50%; }
          50% { background-position: 100% 50%; }
        }
        
        .animate-gradient {
          background-size: 200% 200%;
          animation: gradient 3s ease infinite;
        }
      `}</style>
    </div>
  );
};

// Query Client Setup
const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      refetchOnWindowFocus: false,
      staleTime: 30000,
    },
  },
});

// Root Component
export default function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <TodoApp />
    </QueryClientProvider>
  );
}