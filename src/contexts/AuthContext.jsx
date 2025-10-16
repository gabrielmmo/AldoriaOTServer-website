import { createContext, useContext, useState, useEffect } from 'react'
import { supabase } from '../lib/supabase'

const AuthContext = createContext({})

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null)
  const [loading, setLoading] = useState(true)
  const [accessLevel, setAccessLevel] = useState(0)

  // Function to fetch user's access level from the database
  const fetchAccessLevel = async (userEmail) => {
    if (!userEmail) {
      setAccessLevel(0)
      return
    }

    try {
      const { data, error } = await supabase.rpc('get_user_access_level', {
        user_email: userEmail
      })

      if (error) {
        console.error('Error fetching access level:', error)
        setAccessLevel(0)
        return
      }

      setAccessLevel(data ?? 0)
    } catch (error) {
      console.error('Error fetching access level:', error)
      setAccessLevel(0)
    }
  }

  useEffect(() => {
    // Check active sessions and sets the user
    supabase.auth.getSession().then(({ data: { session } }) => {
      setUser(session?.user ?? null)
      if (session?.user?.email) {
        fetchAccessLevel(session.user.email)
      } else {
        setAccessLevel(0)
      }
      setLoading(false)
    })

    // Listen for changes on auth state (sign in, sign out, etc.)
    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
      setUser(session?.user ?? null)
      if (session?.user?.email) {
        fetchAccessLevel(session.user.email)
      } else {
        setAccessLevel(0)
      }
    })

    return () => subscription.unsubscribe()
  }, [])

  const value = {
    signUp: (data) => supabase.auth.signUp(data),
    signIn: (data) => supabase.auth.signInWithPassword(data),
    signOut: () => supabase.auth.signOut(),
    user,
    accessLevel,
    isStaff: accessLevel >= 1,
    refreshAccessLevel: () => user?.email && fetchAccessLevel(user.email),
  }

  return (
    <AuthContext.Provider value={value}>
      {!loading && children}
    </AuthContext.Provider>
  )
}

// Custom hook to use the auth context
export function useAuth() {
  const context = useContext(AuthContext)
  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider')
  }
  return context
}
