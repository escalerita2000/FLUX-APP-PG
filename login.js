document.addEventListener('DOMContentLoaded', () => {
  // Elements
  const loginForm = document.getElementById('loginForm');
  const usernameInput = document.getElementById('username');
  const passwordInput = document.getElementById('password');
  const togglePasswordBtn = document.getElementById('togglePassword');
  const eyeIcon = document.getElementById('eyeIcon');
  const submitBtn = document.getElementById('submitBtn');
  const submitText = document.getElementById('submitText');
  const btnLoader = document.getElementById('btnLoader');
  const arrowIcon = document.getElementById('arrowIcon');
  const connectionStatus = document.getElementById('connectionStatus');
  const connectionText = document.getElementById('connectionText');
  const toastContainer = document.getElementById('toastContainer');
  const forgotPasswordLink = document.getElementById('forgotPassword');

  // 1. Password Visibility Toggle
  let showPassword = false;
  togglePasswordBtn.addEventListener('click', () => {
    showPassword = !showPassword;
    passwordInput.type = showPassword ? 'text' : 'password';
    
    // Toggle Eye Icon SVG Content
    if (showPassword) {
      // Eye Slashed / Off
      eyeIcon.innerHTML = `
        <path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19m-6.72-1.07a3 3 0 1 1-4.24-4.24" />
        <line x1="1" y1="1" x2="23" y2="23" />
      `;
      togglePasswordBtn.setAttribute('aria-label', 'Ocultar código de seguridad');
    } else {
      // Eye Open
      eyeIcon.innerHTML = `
        <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z" />
        <circle cx="12" cy="12" r="3" />
      `;
      togglePasswordBtn.setAttribute('aria-label', 'Mostrar código de seguridad');
    }
  });

  // 2. Connectivity Monitor (Offline-First Theme)
  function updateOnlineStatus() {
    const isOnline = navigator.onLine;
    
    if (isOnline) {
      connectionStatus.className = 'connection-status online';
      connectionText.textContent = 'Online';
      showToast('Conexión reestablecida con el servidor central de FLUX (P&G S.A.S.).', 'success');
    } else {
      connectionStatus.className = 'connection-status offline';
      connectionText.textContent = 'Offline';
      showToast('Sin conexión. Trabajando en Modo Local. Los despachos guardados se sincronizarán al recuperar red.', 'error');
    }
  }

  window.addEventListener('online', updateOnlineStatus);
  window.addEventListener('offline', updateOnlineStatus);
  
  // Initial check
  if (!navigator.onLine) {
    connectionStatus.className = 'connection-status offline';
    connectionText.textContent = 'Offline';
  }

  // 3. Toast Notification Creator (Light Theme Styled)
  function showToast(message, type = 'error') {
    const toast = document.createElement('div');
    toast.className = `toast toast-${type}`;
    
    // Select Icon based on type
    let iconSvg = '';
    if (type === 'error') {
      // Alert Circle Icon
      iconSvg = `
        <svg viewBox="0 0 24 24">
          <circle cx="12" cy="12" r="10" />
          <line x1="12" y1="8" x2="12" y2="12" />
          <line x1="12" y1="16" x2="12.01" y2="16" />
        </svg>
      `;
    } else {
      // Check Circle Icon
      iconSvg = `
        <svg viewBox="0 0 24 24">
          <path d="M22 11.08V12a10 10 0 1 1-5.93-9.14" />
          <polyline points="22 4 12 14.01 9 11.01" />
        </svg>
      `;
    }

    toast.innerHTML = `
      <div class="toast-icon">${iconSvg}</div>
      <div class="toast-content">${message}</div>
    `;

    toastContainer.appendChild(toast);

    // Animate in
    setTimeout(() => {
      toast.classList.add('show');
    }, 10);

    // Remove after 4 seconds
    setTimeout(() => {
      toast.classList.remove('show');
      setTimeout(() => {
        toast.remove();
      }, 400);
    }, 4000);
  }

  // Input fields basic validation
  function validateInputs() {
    const username = usernameInput.value.trim();
    const password = passwordInput.value.trim();

    if (!username) {
      showToast('Por favor, ingresa tu Código de Operador.');
      usernameInput.focus();
      return false;
    }
    if (!password) {
      showToast('Por favor, ingresa tu Código de Seguridad.');
      passwordInput.focus();
      return false;
    }
    if (password.length < 4) {
      showToast('El código de seguridad debe tener al menos 4 caracteres.');
      passwordInput.focus();
      return false;
    }
    return true;
  }

  // 4. Simulated Authentication Login Process
  loginForm.addEventListener('submit', (e) => {
    e.preventDefault();

    if (!validateInputs()) return;

    const username = usernameInput.value.trim();
    const password = passwordInput.value.trim();

    // Trigger Loading State
    submitBtn.disabled = true;
    submitText.style.opacity = '0.5';
    arrowIcon.style.display = 'none';
    btnLoader.style.display = 'block';

    // Simulate Server Authentication Delay
    setTimeout(() => {
      // Default demo credentials: admin / admin123
      const isValidUser = username.toLowerCase() === 'admin' && password === 'admin123';

      if (isValidUser) {
        showToast('Acceso autorizado. Sincronizando datos de reparto...', 'success');
        
        // Success micro-interaction: animate right panel fade
        setTimeout(() => {
          const rightPanel = document.querySelector('.panel-right');
          rightPanel.style.transform = 'translateX(20px)';
          rightPanel.style.opacity = '0';
          rightPanel.style.transition = 'all 0.5s ease';
          
          setTimeout(() => {
            alert('Simulación: Autenticación exitosa.\nRedirigiendo a la consola de geofencing y sincronización de FLUX (P&G S.A.S.).');
            // Reset page state
            submitBtn.disabled = false;
            submitText.style.opacity = '1';
            arrowIcon.style.display = 'block';
            btnLoader.style.display = 'none';
            usernameInput.value = '';
            passwordInput.value = '';
            rightPanel.style.transform = '';
            rightPanel.style.opacity = '1';
          }, 600);
        }, 1000);

      } else {
        // Reset states
        submitBtn.disabled = false;
        submitText.style.opacity = '1';
        arrowIcon.style.display = 'block';
        btnLoader.style.display = 'none';

        // Error feedback toast
        showToast('Código de operador o seguridad incorrecto. (Usa: admin / admin123)');
      }
    }, 1500);
  });

  // Help technical links trigger
  forgotPasswordLink.addEventListener('click', (e) => {
    e.preventDefault();
    showToast('Centro de Soporte: Comunícate al canal de sistemas de Riohacha o llama al 01-800-REPARTO.', 'success');
  });

  // Welcome banner toast on load
  setTimeout(() => {
    showToast('Consola de Control de FLUX lista. Inicie sesión.', 'success');
  }, 600);

  // 5. Background Image Slider (Crossfade)
  const slides = document.querySelectorAll('.background-slider .slide');
  let currentSlide = 0;
  
  function nextSlide() {
    if (slides.length < 2) return;
    slides[currentSlide].classList.remove('active');
    currentSlide = (currentSlide + 1) % slides.length;
    slides[currentSlide].classList.add('active');
  }
  
  // Cycle slide every 6 seconds
  setInterval(nextSlide, 6000);
});
