import { useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { motion, AnimatePresence } from "framer-motion";
import axios from "axios";
import { useTheme } from "./ThemeContext";
import Game from "./Game";
import LevelRoadmap from "./LevelRoadmap";
import Leaderboard from "./Leaderboard";
import UserProfile from "./UserProfile";
import { NavBar } from "./components/ui/tubelight-navbar";
import CalorieTracker from "./CalorieTracker";

import { Home, Gamepad2, Trophy, User, Palette, Flame } from "lucide-react";

function Dashboard({ user, setUser, token, setToken }) {
  const { theme } = useTheme();
  const [profile, setProfile] = useState(null);
  const [loading, setLoading] = useState(false);
  const [userStats, setUserStats] = useState({
    level: 1,
    xp: 0,
    streak: 0,
    tasksCompleted: 0,
    skillsUnlocked: 0,
    mindfulMinutes: 0
  });
  const [activeSection, setActiveSection] = useState(0);
  const prevSectionRef = useRef(activeSection);
  const [xpAnimations, setXpAnimations] = useState([]);
  const [toast, setToast] = useState(null);
  const [taskXP, setTaskXP] = useState({
    drink_water: 0, breakfast: 0, lunch: 0, dinner: 0, take_break: 0,
    run: 0, coding: 0, reading: 0, meditation: 0, exercise: 0,
    early_bedtime: 0, stretching: 0, journaling: 0, walking: 0,
    gratitude: 0, learning: 0, music: 0, cleaning: 0
  });
  const navigate = useNavigate();

  // Derive API URL from env or location so it's not hardcoded to localhost
  const API_URL = process.env.REACT_APP_API_URL || `${window.location.protocol}//${window.location.hostname}${window.location.port ? `:${window.location.port}` : ''}/api`;

  // Navigation items - use routes from the app
  const navItems = [
    { name: 'Dashboard', url: '/', icon: Home },
    { name: 'Journey', url: '/adventure', icon: Gamepad2 },
    { name: 'AI Assistant', url: '/ai-assistant', icon: Palette },
    { name: 'Games', url: '/game', icon: Trophy },
    { name: 'Leaderboard', url: '/leaderboard', icon: Trophy },
    { name: 'Profile', url: '/profile', icon: User },
    { name: 'Calorie Tracker', url: '/calorie-tracker', icon: Flame }
  ];

  // Helper for authenticated requests
  const makeAuthenticatedRequest = async (url, data = null, method = 'GET') => {
    const config = {
      method,
      url: `${API_URL}${url}`,
      headers: token ? { Authorization: `Bearer ${token}` } : {}
    };
    if (data) config.data = data;
    return axios(config);
  };

  const xpTasks = [
    { id: 'drink_water', name: 'Drink Water', xp: 5, icon: '💧', color: '#06b6d4' },
    { id: 'breakfast', name: 'Breakfast', xp: 10, icon: '🥐', color: '#f59e0b' },
    { id: 'lunch', name: 'Lunch', xp: 15, icon: '🍱', color: '#10b981' },
    { id: 'dinner', name: 'Dinner', xp: 15, icon: '🍽', color: '#ef4444' },
    { id: 'take_break', name: 'Take Break', xp: 8, icon: '☕', color: '#8b5cf6' },
    { id: 'run', name: 'Run', xp: 20, icon: '🏃‍♂', color: '#f97316' },
    { id: 'coding', name: 'Coding', xp: 25, icon: '💻', color: '#3b82f6' },
    { id: 'reading', name: 'Reading', xp: 12, icon: '📚', color: '#6366f1' },
    { id: 'meditation', name: 'Meditation', xp: 18, icon: '🧘‍♀', color: '#14b8a6' },
    { id: 'exercise', name: 'Exercise', xp: 22, icon: '💪', color: '#ec4899' },
    { id: 'early_bedtime', name: 'Early Bedtime', xp: 12, icon: '😴', color: '#8b5cf6' },
    { id: 'stretching', name: 'Stretching', xp: 10, icon: '🤸‍♀', color: '#10b981' },
    { id: 'journaling', name: 'Journaling', xp: 15, icon: '📝', color: '#f59e0b' },
    { id: 'walking', name: 'Walking', xp: 18, icon: '🚶‍♀', color: '#06b6d4' },
    { id: 'gratitude', name: 'Gratitude Practice', xp: 8, icon: '🙏', color: '#fbbf24' },
    { id: 'learning', name: 'Learn Something New', xp: 20, icon: '🎓', color: '#6366f1' },
    { id: 'music', name: 'Listen to Music', xp: 8, icon: '🎵', color: '#ec4899' },
    { id: 'cleaning', name: 'Quick Tidy Up', xp: 10, icon: '🧹', color: '#64748b' },
  ];

  const addXP = async (taskId, xpToAdd) => {
    try {
      const currentToken = localStorage.getItem('token');
      const isOffline = !currentToken || currentToken.startsWith('offline_');

      let newLevel, newXp;

      if (isOffline) {
        const storedUser = JSON.parse(localStorage.getItem('user') || '{}');
        const currentXp = storedUser.xp || 0;
        newXp = currentXp + xpToAdd;
        newLevel = Math.floor(newXp / 100) + 1;
        storedUser.xp = newXp;
        storedUser.level = newLevel;
        storedUser.tasksCompleted = (storedUser.tasksCompleted || 0) + 1;
        localStorage.setItem('user', JSON.stringify(storedUser));
        setUser(storedUser);
      } else {
        const response = await makeAuthenticatedRequest('/users/add-xp', { xp: xpToAdd }, 'POST');
        newLevel = response.data.level;
        newXp = response.data.xp;
      }

      setUserStats(prev => {
        if (newLevel > prev.level) {
          setToast({ message: `Level Up! Reached Level ${newLevel}! ✨`, type: 'success' });
          setTimeout(() => setToast(null), 4000);
        } else {
          setToast({ message: `+${xpToAdd} XP Gained!`, type: 'success' });
          setTimeout(() => setToast(null), 3000);
        }

        return {
          ...prev,
          xp: newXp,
          level: newLevel,
          tasksCompleted: prev.tasksCompleted + 1,
        };
      });

      const newAnimation = { id: Date.now(), xp: xpToAdd, x: window.innerWidth / 2, y: window.innerHeight / 2 };
      setXpAnimations(prev => [...prev, newAnimation]);
      setTimeout(() => setXpAnimations(prev => prev.filter(anim => anim.id !== newAnimation.id)), 2500);
      setTaskXP(prev => ({ ...prev, [taskId]: (prev[taskId] || 0) + 1 }));
    } catch (error) {
      console.error('Error adding XP:', error);
      try {
        const storedUser = JSON.parse(localStorage.getItem('user') || '{}');
        const currentXp = storedUser.xp || 0;
        const newXp = currentXp + xpToAdd;
        const newLevel = Math.floor(newXp / 100) + 1;
        storedUser.xp = newXp;
        storedUser.level = newLevel;
        storedUser.tasksCompleted = (storedUser.tasksCompleted || 0) + 1;
        localStorage.setItem('user', JSON.stringify(storedUser));
        setUser(storedUser);
        setUserStats(prev => ({ ...prev, xp: newXp, level: newLevel, tasksCompleted: prev.tasksCompleted + 1 }));
        setToast({ message: `+${xpToAdd} XP Gained! (Offline Mode)`, type: 'success' });
        setTimeout(() => setToast(null), 3000);
        setTaskXP(prev => ({ ...prev, [taskId]: (prev[taskId] || 0) + 1 }));
      } catch (fallbackError) {
        setToast({ message: 'Failed to add XP. Please try again.', type: 'error' });
        setTimeout(() => setToast(null), 3000);
      }
    }
  };

  useEffect(() => {
    setProfile({ name: "Growth Seeker", email: "demo@example.com", photoURL: null });
    setLoading(false);
  }, []);

  useEffect(() => {
    if (user?._id && token) {
      makeAuthenticatedRequest('/users/profile-stats')
        .then(response => {
          const { progress, stats } = response.data;
          setUserStats({ level: progress.level || 1, xp: progress.xp || 0, streak: stats.streak || 0, tasksCompleted: stats.tasksCompleted || 0, skillsUnlocked: stats.skillsUnlocked || 0, mindfulMinutes: 0 });
        })
        .catch(error => {
          console.error('Error fetching user stats:', error);
          setUserStats({ level: user.level || 1, xp: user.xp || 0, streak: user.streak || 0, tasksCompleted: user.tasksCompleted || 0, skillsUnlocked: 0, mindfulMinutes: 0 });
        });
    }
  }, [user, token]);

  useEffect(() => { prevSectionRef.current = activeSection; }, [activeSection]);

  const tasksCompletedTotal = Object.values(taskXP).reduce((sum, count) => sum + count, 0);
  const totalTaskCount = Math.max(xpTasks.length, 1);
  const progressPercent = Math.min((tasksCompletedTotal / totalTaskCount) * 100, 100);

  return (
    <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 0.8, ease: "easeOut" }} style={{ minHeight: "100vh", background: theme.background, color: theme.textPrimary, position: "relative", overflow: "hidden" }}>

      {/* Decorative gradients */}
      <div className="bg-deco-left" />
      <div className="bg-deco-right" />

      {/* Top Navigation */}
      <motion.div initial={{ opacity: 0, y: -30 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.8, delay: 0.15 }} style={{ position: "sticky", top: 0, zIndex: 100 }}>
        <div style={{ maxWidth: "1200px", margin: "0 auto", padding: "12px 24px", display: "flex", alignItems: "center", gap: "16px", justifyContent: "space-between" }}>
          <div style={{ display: "flex", gap: "12px", alignItems: "center" }}>
            <div className="logo glass-card">DGT</div>
            <div style={{ color: theme.textSecondary, fontWeight: 700 }}>Daily Growth Tracker</div>
          </div>

          <div style={{ display: "flex", gap: "12px", alignItems: "center", flexWrap: "wrap" }}>
            {[
              { title: 'Daily Tasks', icon: '📋', color: '#60a5fa', idx: 0 },
              { title: 'Levels', icon: '🏆', color: '#f59e0b', idx: 1 },
              { title: 'AI Assistant', icon: '🤖', color: '#8b5cf6', idx: 2 },
              { title: 'Fun Challenges', icon: '🎮', color: '#ec4899', idx: 3 },
              { title: 'Leaderboard', icon: '🏆', color: '#f97316', idx: 4 },
              { title: 'Profile', icon: '👤', color: '#06b6d4', idx: 5 },
              { title: 'Calorie Tracker', icon: '🔥', color: '#ff6b6b', idx: 6 },
            ].map((section, i) => (
              <button key={section.title} onClick={() => setActiveSection(section.idx)} className={`nav-btn ${activeSection === section.idx ? 'active' : ''}`} style={{ borderColor: section.color }}>
                <span style={{ marginRight: 8 }}>{section.icon}</span>
                <span style={{ fontWeight: 700 }}>{section.title}</span>
              </button>
            ))}
          </div>
        </div>
      </motion.div>

      {/* Main scroll area */}
      <div className="main-scroll">
        <AnimatePresence initial={false} custom={prevSectionRef.current}>
          <motion.div key={activeSection} custom={prevSectionRef.current} variants={{ enter: (prev) => ({ x: activeSection > prev ? 400 : -400, opacity: 0 }), center: { x: 0, opacity: 1 }, exit: (prev) => ({ x: activeSection > prev ? -400 : 400, opacity: 0 }) }} initial="enter" animate="center" exit="exit" transition={{ x: { type: "spring", stiffness: 260, damping: 30 }, opacity: { duration: 0.2 } }} drag="x" dragConstraints={{ left: 0, right: 0 }} dragElastic={0.12} onDragEnd={(e, { offset }) => { const threshold = 100; if (offset.x < -threshold && activeSection < 6) setActiveSection(s => Math.min(s + 1, 6)); else if (offset.x > threshold && activeSection > 0) setActiveSection(s => Math.max(s - 1, 0)); }} style={{ width: '100%', minHeight: 'calc(100vh - 120px)', display: 'flex', alignItems: 'flex-start', justifyContent: 'center', paddingTop: 24, paddingBottom: 48 }}>

            <div style={{ width: '100%', maxWidth: 1200, padding: '24px' }}>

              {/* Overview / Tasks */}
              {activeSection === 0 && (
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 360px', gap: 24 }}>
                  <div>
                    <div className="glass-card large-card">
                      <h2 className="card-title">About Daily Growth Tracker</h2>
                      <p className="muted">The Daily Growth Tracker helps you turn small habits into big achievements. Earn XP for completing daily tasks, track your progress, and level up your lifestyle one step at a time.</p>
                      <div style={{ display: 'flex', gap: 12, marginTop: 16 }}>
                        {[
                          { icon: '🌟', text: 'Track Progress' },
                          { icon: '🔥', text: 'Earn XP' },
                          { icon: '🧠', text: 'Level Up Mindset' },
                          { icon: '🎯', text: 'Daily Consistency Boost' }
                        ].map(f => (
                          <div key={f.text} className="feature-pill">{f.icon} {f.text}</div>
                        ))}
                      </div>
                    </div>

                    <div className="glass-card" style={{ marginTop: 16 }}>
                      <h3 className="card-title">Daily XP Tasks</h3>
                      <div style={{ display: 'flex', gap: 12, overflowX: 'auto', paddingBottom: 8 }}>
                        {xpTasks.map(task => (
                          <div key={task.id} className="task-card" onClick={() => addXP(task.id, task.xp)}>
                            <div className="task-icon">{task.icon}</div>
                            <div style={{ fontWeight: 800, color: task.color }}>{task.name}</div>
                            <div className="xp-badge">+{task.xp} XP</div>
                            {taskXP[task.id] > 0 && <div className="completed-badge">✓ {taskXP[task.id]}</div>}
                          </div>
                        ))}
                      </div>
                    </div>

                    <div className="glass-card" style={{ marginTop: 16 }}>
                      <h3 className="card-title">Today's Progress</h3>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                        <div style={{ flex: 1 }}>
                          <div className="progress-bar">
                            <div className="progress-inner" style={{ width: `${progressPercent}%` }} />
                            <div className="progress-shine" />
                          </div>
                          <div style={{ marginTop: 8, display: 'flex', justifyContent: 'space-between', color: '#94a3b8' }}>
                            <span>{tasksCompletedTotal} tasks completed</span>
                            <span style={{ color: '#f59e0b', fontWeight: 700 }}>{Math.round(progressPercent)}% Complete!</span>
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* Right column: quick stats & mini profile */}
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
                    <div className="glass-card small-card">
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                        <div>
                          <div style={{ fontSize: 12, color: '#9ca3af' }}>Level</div>
                          <div style={{ fontWeight: 900, fontSize: 22 }}>{userStats.level}</div>
                        </div>
                        <div>
                          <div style={{ fontSize: 12, color: '#9ca3af' }}>XP</div>
                          <div style={{ fontWeight: 900, fontSize: 22 }}>{userStats.xp}</div>
                        </div>
                      </div>
                    </div>

                    <div className="glass-card small-card">
                      <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                        <div style={{ color: '#9ca3af' }}>Streak</div>
                        <div style={{ fontWeight: 800 }}>{userStats.streak}</div>
                      </div>
                    </div>

                    <div className="glass-card small-card">
                      <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                        <div style={{ color: '#9ca3af' }}>Tasks</div>
                        <div style={{ fontWeight: 800 }}>{userStats.tasksCompleted}</div>
                      </div>
                    </div>

                    <div className="glass-card small-card" style={{ textAlign: 'center' }}>
                      <div style={{ fontWeight: 800 }}>Welcome back{profile?.name ? `, ${profile.name.split(' ')[0]}` : ''} 👋</div>
                      <div style={{ fontSize: 12, color: '#94a3b8' }}>{profile?.email}</div>
                    </div>
                  </div>
                </div>
              )}

              {/* Sections 1..6 simplified but styled */}
              {activeSection === 1 && (
                <div className="glass-card full-card">
                  <h2 className="card-title">Epic Level Journey</h2>
                  <LevelRoadmap user={user} />
                </div>
              )}

              {activeSection === 2 && (
                <div className="glass-card full-card" style={{ textAlign: 'center' }}>
                  <h2 className="card-title">AI Assistant</h2>
                  <p className="muted">Your AI Productivity Partner</p>
                  <motion.button onClick={() => navigate('/ai-assistant')} className="cta">💬 Start Chat</motion.button>
                </div>
              )}

              {activeSection === 3 && (
                <div className="glass-card full-card">
                  <h2 className="card-title">Fun Challenges & Games</h2>
                  <div style={{ marginTop: 12 }}><Game /></div>
                </div>
              )}

              {activeSection === 4 && (
                <div className="glass-card full-card">
                  <h2 className="card-title">Global Leaderboard</h2>
                  <Leaderboard />
                </div>
              )}

              {activeSection === 5 && (
                <div className="glass-card full-card">
                  <UserProfile user={user} setUser={setUser} />
                </div>
              )}

              {activeSection === 6 && (
                <div className="glass-card full-card">
                  <h2 className="card-title">Calorie Tracker</h2>
                  <CalorieTracker />
                </div>
              )}

            </div>

        </motion.div>
        </AnimatePresence>
      </div>

      <NavBar items={navItems} />

      {activeSection > 0 && (
        <motion.button onClick={() => setActiveSection(s => Math.max(s - 1, 0))} className="side-btn">←</motion.button>
      )}
      {activeSection < 6 && (
        <motion.button onClick={() => setActiveSection(s => Math.min(s + 1, 6))} className="side-btn">→</motion.button>
      )}

      <AnimatePresence>
        {xpAnimations.map(anim => (
          <motion.div key={anim.id} initial={{ opacity: 1, scale: 0.3, x: anim.x - 30, y: anim.y - 30, color: "#f59e0b" }} animate={{ opacity: 0, scale: 1.8, y: anim.y - 120, x: anim.x - 30 + (Math.random() - 0.5) * 60, transition: { duration: 2.5, ease: "easeOut" } }} exit={{ opacity: 0, scale: 0.5 }} style={{ position: "fixed", fontSize: "1.5rem", fontWeight: "900", pointerEvents: "none", zIndex: 1000 }}>+{anim.xp} XP</motion.div>
        ))}
      </AnimatePresence>

      <AnimatePresence>
        {toast && (
          <motion.div initial={{ opacity: 0, y: 100 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: 100 }} className="toast">
            <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              <span>{toast?.type === 'error' ? '❌' : '✅'}</span>
              <span>{toast?.message}</span>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      <style>{`
        .bg-deco-left { position: absolute; top: 6%; left: 4%; width: 320px; height: 320px; background: radial-gradient(circle, rgba(96,165,250,0.06), transparent 70%); border-radius: 50%; filter: blur(18px); z-index: 1; }
        .bg-deco-right { position: absolute; top: 58%; right: 6%; width: 220px; height: 220px; background: radial-gradient(circle, rgba(168,85,247,0.05), transparent 70%); border-radius: 50%; filter: blur(18px); z-index: 1; }
        .glass-card { backdrop-filter: blur(10px) saturate(140%); background: rgba(255,255,255,0.04); border: 1px solid rgba(255,255,255,0.06); border-radius: 16px; padding: 16px; box-shadow: 0 8px 30px rgba(2,6,23,0.45); color: inherit; position: relative; z-index: 2; }
        .large-card { padding: 24px; }
        .full-card { padding: 28px; margin-bottom: 16px; }
        .small-card { padding: 14px; }
        .card-title { font-weight: 800; font-size: 1.1rem; margin: 0 0 8px 0; }
        .muted { color: #cbd5e1; }
        .feature-pill { background: rgba(255,255,255,0.03); padding: 8px 12px; border-radius: 12px; font-weight: 700; font-size: 0.9rem; }
        .task-card { min-width: 160px; background: linear-gradient(135deg, rgba(255,255,255,0.02), rgba(255,255,255,0.01)); border-radius: 12px; padding: 12px; display: flex; flex-direction: column; gap: 8px; align-items: center; cursor: pointer; position: relative; border: 1px solid rgba(255,255,255,0.04); }
        .task-icon { font-size: 2rem; }
        .xp-badge { background: linear-gradient(90deg, #f59e0b, #ef4444); color: white; padding: 6px 10px; border-radius: 12px; font-weight: 800; }
        .completed-badge { position: absolute; top: 8px; right: 8px; background: rgba(0,0,0,0.25); color: white; padding: 4px 8px; border-radius: 10px; font-weight: 800; }
        .progress-bar { height: 12px; background: rgba(255,255,255,0.06); border-radius: 8px; position: relative; overflow: hidden; }
        .progress-inner { height: 100%; background: linear-gradient(90deg,#f59e0b,#f97316,#ef4444); box-shadow: 0 0 14px rgba(245,158,11,0.35); }
        .progress-shine { position: absolute; top:0; left:0; width:30%; height:100%; background: linear-gradient(90deg, transparent, rgba(255,255,255,0.22), transparent); animation: shine 3s linear infinite; }
        @keyframes shine { 0% { transform: translateX(-100%);} 100% { transform: translateX(400%);} }
        .nav-btn { background: transparent; border: 1px solid transparent; padding: 8px 12px; border-radius: 12px; color: inherit; display: inline-flex; align-items: center; gap: 6px; cursor: pointer; font-weight: 700; }
        .nav-btn.active { background: linear-gradient(135deg, rgba(255,255,255,0.04), rgba(255,255,255,0.02)); box-shadow: 0 6px 18px rgba(2,6,23,0.45); }
        .logo { width: 44px; height: 44px; display: inline-flex; align-items: center; justify-content: center; font-weight: 900; border-radius: 10px; }
        .side-btn { position: fixed; top: 50%; transform: translateY(-50%); z-index: 60; padding: 10px 12px; border-radius: 10px; border: none; background: rgba(255,255,255,0.03); color: inherit; }
        .side-btn:nth-of-type(1) { left: 18px; }
        .side-btn:nth-of-type(2) { right: 18px; }
        .toast { position: fixed; bottom: 30px; left: 50%; transform: translateX(-50%); padding: 12px 20px; border-radius: 12px; z-index: 1001; background: linear-gradient(135deg, #10b981, #059669); color: white; font-weight: 700; box-shadow: 0 12px 40px rgba(0,0,0,0.4); }
        .cta { padding: 12px 20px; border-radius: 12px; background: linear-gradient(135deg,#8b5cf6,#a855f7); color: white; border: none; font-weight: 800; cursor: pointer; }
      `}</style>

    </motion.div>
  );
}

export default Dashboard;
