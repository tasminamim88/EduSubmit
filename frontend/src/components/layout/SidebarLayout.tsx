'use client';

import { useState } from 'react';
import { usePathname, useRouter } from 'next/navigation';
import {
  LayoutDashboard, Users, BookOpen, FileText,
  ClipboardList, LogOut, ChevronLeft, Menu, X, GraduationCap
} from 'lucide-react';
import { logout, getName, getRole } from '@/lib/auth';
import type { Role } from '@/types';

const menuByRole: Record<Role, { name: string; icon: React.ElementType; tab: string }[]> = {
  Admin: [
    { name: 'Users', icon: Users, tab: 'users' },
    { name: 'Classes', icon: BookOpen, tab: 'classes' },
    { name: 'Assignments', icon: FileText, tab: 'assignments' },
    { name: 'Submissions', icon: ClipboardList, tab: 'submissions' },
  ],
  Teacher: [
    { name: 'Assignments', icon: FileText, tab: 'assignments' },
    { name: 'Submissions', icon: ClipboardList, tab: 'submissions' },
  ],
  Student: [
    { name: 'Assignments', icon: FileText, tab: 'assignments' },
    { name: 'My Submissions', icon: ClipboardList, tab: 'submissions' },
  ],
};

interface SidebarLayoutProps {
  children: React.ReactNode;
  activeTab: string;
  onTabChange: (tab: string) => void;
  title: string;
}

export default function SidebarLayout({
  children, activeTab, onTabChange, title
}: SidebarLayoutProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [isCollapsed, setIsCollapsed] = useState(false);
  const role = getRole() as Role;
  const name = getName();
  const initials = name.split(' ').map(n => n[0]).join('').toUpperCase().slice(0, 2);
  const items = menuByRole[role] ?? [];

  return (
    <div className="min-h-screen bg-black relative flex">
      {/* Background gradients — same as login */}
      <div className="fixed inset-0 bg-gradient-to-b from-purple-500/20 via-purple-900/30 to-black pointer-events-none" />
      <div className="fixed top-0 left-1/2 -translate-x-1/2 w-[80vw] h-[40vh] rounded-b-[50%] bg-purple-400/10 blur-[80px] pointer-events-none" />
      <div className="fixed bottom-0 left-1/2 -translate-x-1/2 w-[60vw] h-[40vh] rounded-t-full bg-purple-600/10 blur-[60px] pointer-events-none" />

      {/* Mobile hamburger */}
      <button onClick={() => setIsOpen(!isOpen)}
        className="lg:hidden fixed top-4 left-4 z-50 p-2 rounded-lg bg-white/10 text-white
                   hover:bg-white/20 transition-colors shadow-lg backdrop-blur-sm">
        {isOpen ? <X size={22} /> : <Menu size={22} />}
      </button>

      {/* Mobile overlay */}
      {isOpen && (
        <div className="lg:hidden fixed inset-0 bg-black/60 z-30 backdrop-blur-sm"
          onClick={() => setIsOpen(false)} />
      )}

      {/* Sidebar */}
      <div className={`fixed top-0 left-0 h-full z-40 flex flex-col
                       bg-black/40 backdrop-blur-xl border-r border-white/[0.06]
                       shadow-2xl transition-all duration-300 ease-in-out
                       ${isOpen ? 'translate-x-0' : '-translate-x-full'}
                       lg:translate-x-0
                       ${isCollapsed ? 'lg:w-20' : 'lg:w-64'} w-64`}>

        {/* Header */}
        <div className="flex items-center justify-between p-5 border-b border-white/[0.06]">
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 bg-gradient-to-br from-purple-500 to-purple-700 rounded-lg
                            flex items-center justify-center shadow-lg shadow-purple-500/20">
              <GraduationCap size={16} className="text-white" />
            </div>
            {!isCollapsed && (
              <span className="text-white font-bold text-lg tracking-wide">EduSubmit</span>
            )}
          </div>
          <button onClick={() => setIsCollapsed(!isCollapsed)}
            className="hidden lg:block p-1.5 rounded-lg hover:bg-white/10 text-white/40
                       hover:text-white transition-colors">
            <ChevronLeft size={18}
              className={`transition-transform duration-300 ${isCollapsed ? 'rotate-180' : ''}`} />
          </button>
        </div>

        {/* Role badge */}
        {!isCollapsed && (
          <div className="px-5 pt-4">
            <span className="text-xs bg-purple-500/20 text-purple-300 border border-purple-500/20
                             px-2 py-0.5 rounded-full font-medium capitalize">
              {role}
            </span>
          </div>
        )}

        {/* Nav */}
        <nav className="flex-1 p-4 space-y-1 mt-2">
          {items.map(item => {
            const Icon = item.icon;
            const isActive = activeTab === item.tab;
            return (
              <button key={item.tab}
                onClick={() => { onTabChange(item.tab); setIsOpen(false); }}
                className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl
                            transition-all duration-200 group text-left
                            ${isActive
                              ? 'bg-gradient-to-r from-purple-600/80 to-purple-500/60 text-white shadow-lg shadow-purple-500/20 border border-purple-400/20'
                              : 'text-white/50 hover:bg-white/[0.06] hover:text-white'}`}>
                <Icon size={18}
                  className={`shrink-0 ${isActive ? 'text-white' : 'text-white/40 group-hover:text-white'}`} />
                {!isCollapsed && (
                  <span className="font-medium text-sm">{item.name}</span>
                )}
                {isActive && !isCollapsed && (
                  <div className="ml-auto w-1.5 h-1.5 bg-white rounded-full opacity-80" />
                )}
              </button>
            );
          })}
        </nav>

        {/* User footer */}
        <div className="p-4 border-t border-white/[0.06]">
          {!isCollapsed ? (
            <div className="flex items-center gap-3 px-2 py-2">
              <div className="w-8 h-8 bg-gradient-to-br from-purple-500 to-blue-500 rounded-full
                              flex items-center justify-center shrink-0">
                <span className="text-white font-semibold text-xs">{initials}</span>
              </div>
              <div className="flex-1 min-w-0">
                <p className="text-sm font-medium text-white truncate">{name}</p>
                <p className="text-xs text-white/40 truncate capitalize">{role}</p>
              </div>
              <button onClick={logout}
                className="p-1.5 rounded-lg hover:bg-red-500/20 text-white/30
                           hover:text-red-400 transition-colors">
                <LogOut size={16} />
              </button>
            </div>
          ) : (
            <button onClick={logout}
              className="w-full flex justify-center p-2 rounded-lg hover:bg-red-500/20
                         text-white/30 hover:text-red-400 transition-colors">
              <LogOut size={18} />
            </button>
          )}
        </div>
      </div>

      {/* Main content */}
      <div className={`flex-1 transition-all duration-300 relative z-10
                       ${isCollapsed ? 'lg:ml-20' : 'lg:ml-64'} ml-0`}>
        {/* Top bar */}
        <div className="sticky top-0 z-20 bg-black/20 backdrop-blur-xl border-b border-white/[0.06]
                        px-6 py-4 flex items-center gap-4">
          <div className="ml-10 lg:ml-0">
            <h1 className="text-white font-bold text-xl">{title}</h1>
            <p className="text-white/40 text-xs capitalize">{activeTab}</p>
          </div>
        </div>

        {/* Page content */}
        <div className="p-6">
          {children}
        </div>
      </div>
    </div>
  );
}
