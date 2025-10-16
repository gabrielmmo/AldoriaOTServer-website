import { useState, useEffect } from 'react'
import { supabase } from '../../lib/supabase'
import { useAuth } from '../../contexts/AuthContext'

function LoginContent({ onContentChange }) {
  const { user } = useAuth()
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState(null)
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  
  // Signup states
  const [signupLoading, setSignupLoading] = useState(false)
  const [signupError, setSignupError] = useState(null)
  const [signupSuccess, setSignupSuccess] = useState(false)
  const [signupEmail, setSignupEmail] = useState('')
  const [signupPassword, setSignupPassword] = useState('')
  const [signupPasswordConfirm, setSignupPasswordConfirm] = useState('')
  const [showPasswordRequirements, setShowPasswordRequirements] = useState(false)

  // Password validation functions
  const hasMinLength = signupPassword.length >= 8
  const hasNumber = /\d/.test(signupPassword)
  const hasSpecialChar = /[!@#$%^&*(),.?":{}|<>]/.test(signupPassword)
  const passwordsMatch = signupPassword === signupPasswordConfirm && signupPasswordConfirm.length > 0
  const isPasswordValid = hasMinLength && hasNumber && hasSpecialChar

  // Redirect to manage account if user is already logged in
  useEffect(() => {
    if (user) {
      onContentChange('manage')
    }
  }, [user, onContentChange])

  const handleLogin = async (e) => {
    e.preventDefault()
    try {
      setError(null)
      setLoading(true)
      
      const { data, error } = await supabase.auth.signInWithPassword({
        email,
        password,
      })

      if (error) throw error
      
      // Successfully logged in
      console.log('Logged in:', data)
      // Redirect to manage account page after successful login
      onContentChange('manage')
      
    } catch (error) {
      setError(error.message)
    } finally {
      setLoading(false)
    }
  }

  const handleSignup = async (e) => {
    e.preventDefault()
    try {
      setSignupError(null)
      setSignupSuccess(false)
      setSignupLoading(true)
      
      // Validate password requirements
      if (!hasMinLength) {
        throw new Error('A senha deve ter no mínimo 8 caracteres')
      }
      if (!hasNumber) {
        throw new Error('A senha deve conter pelo menos um número')
      }
      if (!hasSpecialChar) {
        throw new Error('A senha deve conter pelo menos um caractere especial')
      }
      
      // Validate password match
      if (signupPassword !== signupPasswordConfirm) {
        throw new Error('As senhas não coincidem')
      }
      
      const { data, error } = await supabase.auth.signUp({
        email: signupEmail,
        password: signupPassword,
      })

      if (error) throw error
      
      // Successfully signed up
      console.log('Signed up:', data)
      setSignupSuccess(true)
      // Clear form
      setSignupEmail('')
      setSignupPassword('')
      setSignupPasswordConfirm('')
      setShowPasswordRequirements(false)
      
    } catch (error) {
      setSignupError(error.message)
    } finally {
      setSignupLoading(false)
    }
  }

  return (
    <section className="mb-6 bg-backgroundBrown font-fontBrown">

      {/* Header */}
      <div 
        className="px-4 py-0"
        style={{
          backgroundImage: 'url("/ui/title-green.gif")',
          backgroundRepeat: 'repeat-x',
          backgroundPosition: 'left top'
        }}
      >
        <h1 className="text-fontBeige font-martel text-2xl flex items-center"
        style={{
          textShadow: '-1px -1px 0 #000, 1px -1px 0 #000, -1px 1px 0 #000, 1px 1px 0 #000'
        }}
        >
          Gerenciamento de Conta
        </h1>
      </div>

      {/* Content Area */}
      <div className="space-y-6 ring-1 ring-fontBrown p-2 ml-1 mr-1 bg-backgroundBeige">
        
        {/* Error Message */}
        {error && (
          <div className="bg-backgroundBeigeDark border-4 border-gray-500 text-[#EF001A] px-4 py-2 flex items-center gap-2">
            <img src="/ui/attentionsign.gif" className="w-8" />
            <div>
              <p className="font-bold">O seguinte erro ocorreu:</p>
              {error}
            </div>
          </div>
        )}

        {/* Form Entrar Com Conta */}
        <div className="bg-backgroundBeigeDark border-4 border-gray-500 ring-1 ring-black">

          <h2 className="bg-backgroundDust p-2 text-white font-bold text-md border-b-4 border-gray-500">Entre com sua conta Aldória</h2>

          <form onSubmit={handleLogin} className="space-y-2 p-4 bg-[#F1E0C5]">
            
            <div className="space-y-2 bg-backgroundBeigeDark p-2 border-2 border-[#FAF0D7] ring-2 ring-[#5F4D41] shadow-[5px_8px_4px_rgba(135,96,63,0.9)]"> 

              {/* Email */}
              <div className="flex items-center justify-between gap-4">
                <label htmlFor="email" className="font-bold text-[#5A2800]">
                  Email:&nbsp;
                </label>
                <input
                  id="email"
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="flex-1 px-2 py-1 border border-gray-500 bg-white text-black"
                  required
                />
              </div>

              {/* Senha */}
              <div className="flex items-center justify-between gap-4">
                <label htmlFor="password" className="font-bold text-[#5A2800]">
                  Senha:
                </label>
                <input
                  id="password"
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="flex-1 px-2 py-1 border border-gray-500 bg-white text-black"
                  required
                />
              </div>
              
              {/* Button Entrar */}
              <div className="flex justify-end">
                <button
                  type="submit"
                  disabled={loading}
                  className="
                  hover:brightness-110
                  bg-[#0010CB] hover:bg-[#005EEE] text-[#FCD954] font-martel px-12 py-1 border-2 border-black rounded-md 
                  [background:linear-gradient(180deg,#0a2bb8_0%,#0b42ff_38%,#0b4bff_50%,#0b35e2_62%,#08259d_100%)]
                  " style={{
                  textShadow: '-1px -1px 0 #000, 1px -1px 0 #000, -1px 1px 0 #000, 1px 1px 0 #000',
                  boxShadow: 'inset 0 1px 0 rgba(255,255,255,.35), inset 0 -2px 0 rgba(0, 0, 0, 0.45), inset 0 0 0 1px #0a1f86'
                }}
                >
                  {loading ? 'Carregando' : 'Entrar'}
                </button>
              </div>

            </div>
           </form>
         </div>
        
        
        <h1 className="font-bold text-2xl text-fontBrown mb-6">Novo em Aldória?</h1>
        {/* Create Account */}
        <div className="bg-backgroundBeigeDark border-4 border-gray-500 ring-1 ring-black">

          <h2 className="bg-backgroundDust p-2 text-white font-bold text-md border-b-4 border-gray-500">Criação de conta</h2>

          {/* Signup Success Message */}
          {signupSuccess && (
            <div className="m-4 bg-green-50 border-4 border-green-500 text-green-800 px-4 py-3 flex items-center gap-2">
              <div>
                <p className="font-bold">Conta criada com sucesso!</p>
                <p className="text-sm mt-1">Verifique seu email para confirmar sua conta e depois faça login acima.</p>
              </div>
            </div>
          )}

          {/* Signup Error Message */}
          {signupError && (
            <div className="m-4 bg-backgroundBeigeDark border-4 border-gray-500 text-[#EF001A] px-4 py-2 flex items-center gap-2">
              <img src="/ui/attentionsign.gif" className="w-8" alt="Error" />
              <div>
                <p className="font-bold">O seguinte erro ocorreu:</p>
                {signupError}
              </div>
            </div>
          )}

          <form onSubmit={handleSignup} className="space-y-2 p-4 bg-[#F1E0C5]">
            
            <div className="space-y-2 bg-backgroundBeigeDark p-2 border-2 border-[#FAF0D7] ring-2 ring-[#5F4D41] shadow-[5px_8px_4px_rgba(135,96,63,0.9)]"> 

              {/* Email */}
              <div className="flex items-center justify-between gap-4">
                <label htmlFor="signup-email" className="font-bold text-[#5A2800]">
                  Email:&nbsp;
                </label>
                <input
                  id="signup-email"
                  type="email"
                  value={signupEmail}
                  onChange={(e) => setSignupEmail(e.target.value)}
                  className="flex-1 px-2 py-1 border border-gray-500 bg-white text-black"
                  required
                  disabled={signupLoading}
                />
              </div>

              {/* Password */}
              <div className="flex items-center justify-between gap-4">
                <label htmlFor="signup-password" className="font-bold text-[#5A2800]">
                  Senha:
                </label>
                <input
                  id="signup-password"
                  type="password"
                  value={signupPassword}
                  onChange={(e) => setSignupPassword(e.target.value)}
                  onFocus={() => setShowPasswordRequirements(true)}
                  className="flex-1 px-2 py-1 border border-gray-500 bg-white text-black"
                  required
                  minLength={8}
                  disabled={signupLoading}
                />
              </div>

              {/* Confirm Password */}
              <div className="flex items-center justify-between gap-4">
                <label htmlFor="signup-password-confirm" className="font-bold text-[#5A2800]">
                  Confirmar Senha:
                </label>
                <input
                  id="signup-password-confirm"
                  type="password"
                  value={signupPasswordConfirm}
                  onChange={(e) => setSignupPasswordConfirm(e.target.value)}
                  className="flex-1 px-2 py-1 border border-gray-500 bg-white text-black"
                  required
                  minLength={8}
                  disabled={signupLoading}
                />
              </div>

              {/* Password Requirements and Match Indicators - Below Confirm Password */}
              {(showPasswordRequirements || signupPassword.length > 0) && (
                <div className="bg-[#FAF0D7] border-2 border-[#5F4D41] p-3 rounded space-y-1.5 text-sm">
                  <p className="font-bold text-[#5A2800] mb-2 text-xs">Requisitos da senha:</p>
                  
                  <div className="flex items-center gap-2">
                    <div className={`w-4 h-4 rounded-full flex items-center justify-center text-xs font-bold ${
                      hasMinLength ? 'bg-green-500 text-white' : 'bg-gray-300 text-gray-600'
                    }`}>
                      {hasMinLength ? '✓' : '✕'}
                    </div>
                    <span className={hasMinLength ? 'text-green-700 font-semibold' : 'text-gray-600'}>
                      Mínimo 8 caracteres
                    </span>
                  </div>

                  <div className="flex items-center gap-2">
                    <div className={`w-4 h-4 rounded-full flex items-center justify-center text-xs font-bold ${
                      hasNumber ? 'bg-green-500 text-white' : 'bg-gray-300 text-gray-600'
                    }`}>
                      {hasNumber ? '✓' : '✕'}
                    </div>
                    <span className={hasNumber ? 'text-green-700 font-semibold' : 'text-gray-600'}>
                      Pelo menos um número
                    </span>
                  </div>

                  <div className="flex items-center gap-2">
                    <div className={`w-4 h-4 rounded-full flex items-center justify-center text-xs font-bold ${
                      hasSpecialChar ? 'bg-green-500 text-white' : 'bg-gray-300 text-gray-600'
                    }`}>
                      {hasSpecialChar ? '✓' : '✕'}
                    </div>
                    <span className={hasSpecialChar ? 'text-green-700 font-semibold' : 'text-gray-600'}>
                      Caractere especial (!@#$%^&*)
                    </span>
                  </div>

                  {/* Password Match Indicator */}
              {signupPasswordConfirm.length > 0 && (
                <div>
                  <hr className="my-2 border-gray-500" />
                  {passwordsMatch ? (
                    <div className="flex items-center gap-2 text-sm">
                      <div className="w-4 h-4 bg-green-500 rounded-full flex items-center justify-center text-xs font-bold text-white">
                        ✓
                      </div>
                      <span className="text-green-700 font-semibold">As senhas coincidem</span>
                    </div>
                  ) : (
                    <div className="flex items-center gap-2 text-sm">
                      <div className="w-4 h-4 bg-red-500 rounded-full flex items-center justify-center text-xs font-bold text-white">
                        ✕
                      </div>
                      <span className="text-red-700 font-semibold">As senhas não coincidem</span>
                    </div>
                  )}
                </div>
              )}

                </div>
              )}

              
              
              {/* Button Criar Conta */}
              <div className="flex justify-end">
                <button
                  type="submit"
                  disabled={signupLoading || !isPasswordValid || !passwordsMatch}
                  className="
                  hover:brightness-110
                  bg-[#0010CB] hover:bg-[#005EEE] text-[#FCD954] font-martel px-8 py-1 border-2 border-black rounded-md 
                  [background:linear-gradient(180deg,#0a2bb8_0%,#0b42ff_38%,#0b4bff_50%,#0b35e2_62%,#08259d_100%)]
                  disabled:opacity-50 disabled:cursor-not-allowed
                  " style={{
                  textShadow: '-1px -1px 0 #000, 1px -1px 0 #000, -1px 1px 0 #000, 1px 1px 0 #000',
                  boxShadow: 'inset 0 1px 0 rgba(255,255,255,.35), inset 0 -2px 0 rgba(0, 0, 0, 0.45), inset 0 0 0 1px #0a1f86'
                }}
                >
                  {signupLoading ? 'Criando...' : 'Criar Conta'}
                </button>
              </div>

            </div>
          </form>
        </div>

        {/* OLD SYSTEM - DO NOT REMOVE
        <div className="mx-auto text-fontBrown p-4">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-center">
            <div className="space-y-2">
              <h1 className="font-bold text-2xl mb-6">Novo em Aldória?</h1>
              <p className="mb-6 font-bold">Siga o passo a passo para criar sua conta no servidor:</p>
              <p>1. Faça o download do cliente Aldória.</p>
              <p>2. Utilize as credenciais <b>Account Number 1</b> e <b>Password 1</b> para acessar o <i>Account Manager</i>.</p>
              <p>3. Crie uma conta com as credenciais que desejar e seu primeiro personagem.</p>
              <p>4. Faça o login com a conta recém criada e divirta-se!</p>
            </div>
            
            <div className="flex flex-col items-center lg:items-end">
              <img 
                src="/assets/Ferumbras_Finger.png" 
                alt="Ferumbras Finger" 
                className="max-w-full h-auto"
              />
              <button 
                onClick={() => onContentChange('download')}
                className="
                px-6 py-2 rounded-lg transition-all duration-200 ease-in-out
                hover:brightness-110
                bg-[#0010CB] hover:bg-[#005EEE] text-[#FCD954] font-bold font-martel border-2 border-black 
                [background:linear-gradient(180deg,#0a2bb8_0%,#0b42ff_38%,#0b4bff_50%,#0b35e2_62%,#08259d_100%)]
                " style={{
                textShadow: '-1px -1px 0 #000, 1px -1px 0 #000, -1px 1px 0 #000, 1px 1px 0 #000',
                boxShadow: 'inset 0 1px 0 rgba(255,255,255,.35), inset 0 -2px 0 rgba(0, 0, 0, 0.45), inset 0 0 0 1px #0a1f86'
              }}>
                Fazer Download
              </button>
            </div>
          </div>
        </div>
        */}

      </div>
      
      <p>&nbsp;</p>
    </section>
    
  )
}

export default LoginContent
