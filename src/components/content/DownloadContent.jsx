import { ClientDownloadLinkAndroid, ClientDownloadLinkWindows } from '../../constants';
import { useAuth } from '../../contexts/AuthContext';
import { useState, useRef, useEffect } from 'react';
import { supabase } from '../../lib/supabase';

function DownloadContent() {
  const { user } = useAuth();
  const windowsFileInputRef = useRef(null);
  const androidFileInputRef = useRef(null);
  const [uploadingWindows, setUploadingWindows] = useState(false);
  const [uploadingAndroid, setUploadingAndroid] = useState(false);
  const [windowsDownloadUrl, setWindowsDownloadUrl] = useState(ClientDownloadLinkWindows);
  const [androidDownloadUrl, setAndroidDownloadUrl] = useState(ClientDownloadLinkAndroid);

  useEffect(() => {
    fetchDownloadUrls();
  }, []);

  const fetchDownloadUrls = async () => {
    try {
      // Get Windows client URL
      const { data: windowsData } = await supabase.storage
        .from('public_external')
        .getPublicUrl('client/windows_installer.exe');
      
      if (windowsData?.publicUrl) {
        setWindowsDownloadUrl(windowsData.publicUrl);
      }

      // Get Android client URL
      const { data: androidData } = await supabase.storage
        .from('public_external')
        .getPublicUrl('client/android_mobile.apk');
      
      if (androidData?.publicUrl) {
        setAndroidDownloadUrl(androidData.publicUrl);
      }
    } catch (error) {
      console.error('Error fetching download URLs:', error);
      // Keep fallback URLs if there's an error
    }
  };

  const handleWindowsFileSelect = () => {
    windowsFileInputRef.current?.click();
  };

  const handleAndroidFileSelect = () => {
    androidFileInputRef.current?.click();
  };

  const handleWindowsFileUpload = async (event) => {
    const file = event.target.files?.[0];
    if (!file) return;

    try {
      setUploadingWindows(true);
      
      // Upload to Supabase storage
      const { error: uploadError } = await supabase.storage
        .from('public_external')
        .upload('client/windows_installer.exe', file, {
          upsert: true,
          cacheControl: '0'
        });

      if (uploadError) throw uploadError;
      
      // Refresh download URLs
      await fetchDownloadUrls();
      
      alert('Cliente Windows atualizado com sucesso!');
    } catch (error) {
      console.error('Error uploading Windows client:', error);
      alert('Erro ao atualizar o cliente Windows. Por favor, tente novamente.');
    } finally {
      setUploadingWindows(false);
      // Reset file input
      if (windowsFileInputRef.current) {
        windowsFileInputRef.current.value = '';
      }
    }
  };

  const handleAndroidFileUpload = async (event) => {
    const file = event.target.files?.[0];
    if (!file) return;

    try {
      setUploadingAndroid(true);
      
      // Upload to Supabase storage
      const { error: uploadError } = await supabase.storage
        .from('public_external')
        .upload('client/android_mobile.apk', file, {
          upsert: true,
          cacheControl: '0'
        });

      if (uploadError) throw uploadError;
      
      // Refresh download URLs
      await fetchDownloadUrls();
      
      alert('Cliente Android atualizado com sucesso!');
    } catch (error) {
      console.error('Error uploading Android client:', error);
      alert('Erro ao atualizar o cliente Android. Por favor, tente novamente.');
    } finally {
      setUploadingAndroid(false);
      // Reset file input
      if (androidFileInputRef.current) {
        androidFileInputRef.current.value = '';
      }
    }
  };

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
        >Download</h1>
        {/* Upload buttons for authenticated users */}
        {user && (
          <div className="flex flex-col sm:flex-row gap-4 justify-left mb-2">
            <div className="flex items-center gap-2">
              <button
                onClick={handleWindowsFileSelect}
                disabled={uploadingWindows}
                className={`text-blue text-sm hover:underline cursor-pointer ${uploadingWindows ? 'opacity-50 pointer-events-none' : ''}`}
              >
                {uploadingWindows ? 'Atualizando Windows...' : 'Atualizar Cliente Windows'}
              </button>
              <svg width="20" height="20" viewBox="0 0 24 24" fill="blue">
                <path stroke="none" d="M0 0h24v24H0z" fill="none"/>
                <path d="M12 2l.117 .007a1 1 0 0 1 .876 .876l.007 .117v4l.005 .15a2 2 0 0 0 1.838 1.844l.157 .006h4l.117 .007a1 1 0 0 1 .876 .876l.007 .117v9a3 3 0 0 1 -2.824 2.995l-.176 .005h-10a3 3 0 0 1 -2.995 -2.824l-.005 -.176v-14a3 3 0 0 1 2.824 -2.995l.176 -.005zm0 9l-.09 .004l-.058 .007l-.118 .025l-.105 .035l-.113 .054l-.111 .071a1 1 0 0 0 -.112 .097l-2.5 2.5a1 1 0 0 0 0 1.414l.094 .083a1 1 0 0 0 1.32 -.083l.793 -.793v3.586a1 1 0 0 0 2 0v-3.585l.793 .792a1 1 0 0 0 1.414 -1.414l-2.5 -2.5l-.082 -.073l-.104 -.074l-.098 -.052l-.11 -.044l-.112 -.03l-.126 -.017z"/>
                <path d="M19 7h-4l-.001 -4.001z"/>
              </svg>
              <input
                type="file"
                ref={windowsFileInputRef}
                onChange={handleWindowsFileUpload}
                accept=".exe"
                className="hidden"
              />
            </div>
            
            <div className="flex items-center gap-2">
              <button
                onClick={handleAndroidFileSelect}
                disabled={uploadingAndroid}
                className={`text-blue text-sm hover:underline cursor-pointer ${uploadingAndroid ? 'opacity-50 pointer-events-none' : ''}`}
              >
                {uploadingAndroid ? 'Atualizando Android...' : 'Atualizar Cliente Android'}
              </button>
              <svg width="20" height="20" viewBox="0 0 24 24" fill="blue">
                <path stroke="none" d="M0 0h24v24H0z" fill="none"/>
                <path d="M12 2l.117 .007a1 1 0 0 1 .876 .876l.007 .117v4l.005 .15a2 2 0 0 0 1.838 1.844l.157 .006h4l.117 .007a1 1 0 0 1 .876 .876l.007 .117v9a3 3 0 0 1 -2.824 2.995l-.176 .005h-10a3 3 0 0 1 -2.995 -2.824l-.005 -.176v-14a3 3 0 0 1 2.824 -2.995l.176 -.005zm0 9l-.09 .004l-.058 .007l-.118 .025l-.105 .035l-.113 .054l-.111 .071a1 1 0 0 0 -.112 .097l-2.5 2.5a1 1 0 0 0 0 1.414l.094 .083a1 1 0 0 0 1.32 -.083l.793 -.793v3.586a1 1 0 0 0 2 0v-3.585l.793 .792a1 1 0 0 0 1.414 -1.414l-2.5 -2.5l-.082 -.073l-.104 -.074l-.098 -.052l-.11 -.044l-.112 -.03l-.126 -.017z"/>
                <path d="M19 7h-4l-.001 -4.001z"/>
              </svg>
              <input
                type="file"
                ref={androidFileInputRef}
                onChange={handleAndroidFileUpload}
                accept=".apk"
                className="hidden"
              />
            </div>
          </div>
        )}
      </div>
      
      <div className="ring-1 ring-fontBrown text-fontBrown p-6 ml-1 mr-1 bg-backgroundBeige">
        
        <div className="mx-auto text-center items-center relative" style={{
          backgroundImage: 'url("/assets/bg-thais.jpg")',
          backgroundRepeat: 'no-repeat',
          backgroundSize: 'auto',
          backgroundPosition: 'center'
        }}>
          <h1 className="font-bold text-2xl mb-2">Entre para o Mundo de Aldória</h1>
          <p className="mb-6 text-md">Nada de Homer Simpson por aqui! Faça o download do cliente próprio de Aldória.</p>
          <div className="flex flex-col items-center">
            <img src="/assets/newcomer-lady-homer.png" className="w-[300px]" />
            <div className="flex gap-4">
              <button 
                onClick={() => { window.open(ClientDownloadLinkWindows , '_blank') }}
                className="
                w-[150px] h-[60px] px-6 rounded-lg transition-all duration-200 ease-in-out
                hover:brightness-125
                bg-[#0010CB] hover:bg-[#005EEE] text-white font-bold border-2 border-black 
                [background:linear-gradient(180deg,#0a2bb8_0%,#0b42ff_38%,#0b4bff_50%,#0b35e2_62%,#08259d_100%)]
                flex items-center justify-center
                " style={{
                textShadow: '-1px -1px 0 #000, 1px -1px 0 #000, -1px 1px 0 #000, 1px 1px 0 #000',
                boxShadow: 'inset 0 1px 0 rgba(255,255,255,.35), inset 0 -2px 0 rgba(0, 0, 0, 0.45), inset 0 0 0 1px #0a1f86'
              }}>
                <svg width="40" height="32" viewBox="0 0 24 24" fill="white"><path stroke="none" d="M0 0h24v24H0z" fill="none"/><path d="M21 13v5c0 1.57 -1.248 2.832 -2.715 2.923l-.113 .003l-.042 .018a1 1 0 0 1 -.336 .056l-.118 -.008l-4.676 -.585v-7.407zm-10 0v7.157l-5.3 -.662c-1.514 -.151 -2.7 -1.383 -2.7 -2.895v-3.6zm0 -9.158v7.158h-8v-3.6c0 -1.454 1.096 -2.648 2.505 -2.87zm10 2.058v5.1h-8v-7.409l4.717 -.589c1.759 -.145 3.283 1.189 3.283 2.898" /></svg>
                Windows
              </button>
              <button 
                onClick={() => { window.open(ClientDownloadLinkAndroid , '_blank') }}
                className="
                w-[150px] h-[60px] px-6 rounded-lg transition-all duration-200 ease-in-out
                hover:brightness-125
                bg-[#0010CB] hover:bg-[#005EEE] text-white font-bold border-2 border-black 
                [background:linear-gradient(180deg,#0a2bb8_0%,#0b42ff_38%,#0b4bff_50%,#0b35e2_62%,#08259d_100%)]
                flex items-center justify-center
                " style={{
                textShadow: '-1px -1px 0 #000, 1px -1px 0 #000, -1px 1px 0 #000, 1px 1px 0 #000',
                boxShadow: 'inset 0 1px 0 rgba(255,255,255,.35), inset 0 -2px 0 rgba(0, 0, 0, 0.45), inset 0 0 0 1px #0a1f86'
              }}>
                <svg width="40" height="32" viewBox="0 0 24 24" fill="white" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path stroke="none" d="M0 0h24v24H0z" fill="none"/><path d="M4 10l0 6" /><path d="M20 10l0 6" /><path d="M7 9h10v8a1 1 0 0 1 -1 1h-8a1 1 0 0 1 -1 -1v-8a5 5 0 0 1 10 0" /><path d="M8 3l1 2" /><path d="M16 3l-1 2" /><path d="M9 18l0 3" /><path d="M15 18l0 3" /></svg>
                Android
              </button>
            </div>
          </div>
        </div>
        
      </div>
      <p>&nbsp;</p>
    </section>
  )
}

export default DownloadContent
