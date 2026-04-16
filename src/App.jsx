import React, { useState, useEffect } from 'react';
import { initializeApp } from 'firebase/app';
import { 
  getAuth, 
  signInWithCustomToken, 
  signInAnonymously, 
  onAuthStateChanged,
  signInWithEmailAndPassword,
  signOut
} from 'firebase/auth';
import { getFirestore, collection, doc, setDoc, deleteDoc, onSnapshot } from 'firebase/firestore';
import { 
  Calendar, 
  User, 
  Ruler, 
  Package, 
  DollarSign, 
  Plus, 
  Trash2, 
  Grid2X2,
  CheckCircle2,
  Image as ImageIcon,
  MapPin,
  Layers,
  Type,
  Upload,
  Phone,
  FileText,
  Edit,
  ChevronLeft,
  ChevronRight,
  CalendarDays,
  Truck,
  Sparkles,
  RotateCw,
  Cloud,
  Lock,
  LogOut
} from 'lucide-react';

const MODULE_SIZE = 1.25; // Tamaño del módulo en metros

// =====================================================================
// 1. CONFIGURACIÓN DE TU BASE DE DATOS (FIREBASE)
// Pega aquí los datos de tu proyecto cuando lo vayas a publicar.
// =====================================================================
const miConfiguracion = {
  apiKey: "AIzaSyAvvqeqTm2YoHNvhUUsvg1JZI4t2p71N1s",
  authDomain: "renta-de-pistas.firebaseapp.com",
  projectId: "renta-de-pistas",
  storageBucket: "renta-de-pistas.firebasestorage.app",
  messagingSenderId: "80554603986",
  appId: "1:80554603986:web:b8280489f316658149840b",
  measurementId: "G-0JKZ9R52GX"
};

// =====================================================================
// Lógica interna para que funcione aquí en la prueba o en tu web real
// =====================================================================
const isAiEnvironment = typeof __firebase_config !== 'undefined';
const aiConfig = isAiEnvironment ? JSON.parse(__firebase_config) : null;
const firebaseConfig = aiConfig || (miConfiguracion.apiKey ? miConfiguracion : null);

const app = firebaseConfig ? initializeApp(firebaseConfig) : null;
const auth = app ? getAuth(app) : null;
const db = app ? getFirestore(app) : null;
const appId = typeof __app_id !== 'undefined' ? __app_id : (miConfiguracion.projectId || 'mi-app-pistas');

export default function App() {
  // Estados principales de la app
  const [rentals, setRentals] = useState([]);
  const [clientName, setClientName] = useState('');
  const [clientPhone, setClientPhone] = useState('');
  const [eventDate, setEventDate] = useState('');
  const [modulesWidth, setModulesWidth] = useState(4);
  const [modulesLength, setModulesLength] = useState(4);
  const [material, setMaterial] = useState('Charol Blanco');
  const [monogramColor, setMonogramColor] = useState('Ninguno');
  const [venueName, setVenueName] = useState('');
  const [floorLevel, setFloorLevel] = useState('Planta Baja');
  const [pricePerModule, setPricePerModule] = useState(250);
  const [monogramWidth, setMonogramWidth] = useState(1.5);
  const [monogramLength, setMonogramLength] = useState(1.5);
  const [monogramPricePerM2, setMonogramPricePerM2] = useState(350);
  const [lonaPricePerM2, setLonaPricePerM2] = useState(150); 
  const [previewImage, setPreviewImage] = useState(null); 
  const [imageScale, setImageScale] = useState(90); 
  const [imageCover, setImageCover] = useState(false); 
  const [imageRotation, setImageRotation] = useState(0); 
  const [editingId, setEditingId] = useState(null); 
  const [currentCalendarDate, setCurrentCalendarDate] = useState(new Date()); 
  const [businessLogo, setBusinessLogo] = useState(null); 
  const [isExtendedLocation, setIsExtendedLocation] = useState(false); 
  const [extraFee, setExtraFee] = useState(0); 
  const [advancePayment, setAdvancePayment] = useState(0);
  
  const [effects, setEffects] = useState({ niebla: false, chisperos: false, fuegos: false, otros: false });
  const [otrosDetail, setOtrosDetail] = useState('');
  const [effectsCost, setEffectsCost] = useState(0);

  // Estados de Autenticación
  const [user, setUser] = useState(null);
  const [isCheckingAuth, setIsCheckingAuth] = useState(true);
  const [loginEmail, setLoginEmail] = useState('');
  const [loginPassword, setLoginPassword] = useState('');
  const [loginError, setLoginError] = useState('');
  const [isLoadingAuth, setIsLoadingAuth] = useState(false);

  // Recuperar logo local
  useEffect(() => {
    const savedLogo = localStorage.getItem('pistas_logo_fixed');
    if (savedLogo) {
      setBusinessLogo(savedLogo);
    }
  }, []);

  // Inicialización y Autenticación
  useEffect(() => {
    if (!auth) {
      setIsCheckingAuth(false);
      return;
    }
    const initAuth = async () => {
      try {
        if (isAiEnvironment) {
          // Autologueo solo para el entorno de prueba de IA
          if (typeof __initial_auth_token !== 'undefined' && __initial_auth_token) {
            await signInWithCustomToken(auth, __initial_auth_token);
          } else {
            await signInAnonymously(auth);
          }
        }
      } catch (error) {
        console.error("Error de autenticación:", error);
      }
    };
    initAuth();
    
    const unsubscribe = onAuthStateChanged(auth, (currentUser) => {
      setUser(currentUser);
      setIsCheckingAuth(false);
    });
    return () => unsubscribe();
  }, []);

  // Sincronización en tiempo real con Firestore
  useEffect(() => {
    if (!user || !db) return;
    
    const rentalsRef = collection(db, 'artifacts', appId, 'users', user.uid, 'rentals');
    const unsubscribeRentals = onSnapshot(rentalsRef, (snapshot) => {
      const data = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
      setRentals(data);
    }, (error) => console.error("Error cargando rentas:", error));

    const settingsRef = doc(db, 'artifacts', appId, 'users', user.uid, 'settings', 'general');
    const unsubscribeSettings = onSnapshot(settingsRef, (docSnap) => {
      if (docSnap.exists() && docSnap.data().businessLogo) {
        const cloudLogo = docSnap.data().businessLogo;
        setBusinessLogo(cloudLogo);
        localStorage.setItem('pistas_logo_fixed', cloudLogo); 
      }
    }, (error) => console.error("Error cargando logo de la nube:", error));

    return () => {
      unsubscribeRentals();
      unsubscribeSettings();
    };
  }, [user]);

  // Funciones de Login y Logout
  const handleLogin = async (e) => {
    e.preventDefault();
    setIsLoadingAuth(true);
    setLoginError('');
    try {
      await signInWithEmailAndPassword(auth, loginEmail, loginPassword);
    } catch (error) {
      setLoginError('Correo o contraseña incorrectos.');
    }
    setIsLoadingAuth(false);
  };

  const handleLogout = async () => {
    if (auth) {
      await signOut(auth);
    }
  };

  const widthMeters = (modulesWidth * MODULE_SIZE).toFixed(2);
  const lengthMeters = (modulesLength * MODULE_SIZE).toFixed(2);
  const totalModules = modulesWidth * modulesLength;
  const trackArea = parseFloat(widthMeters) * parseFloat(lengthMeters);
  const hasMonogram = monogramColor !== 'Ninguno';
  const monogramArea = hasMonogram ? (monogramWidth * monogramLength) : 0;
  const monogramTotalCost = monogramArea * monogramPricePerM2;
  const lonaTotalCost = material === 'Lona Impresa' ? (trackArea * lonaPricePerM2) : 0;
  const pistaCost = totalModules * pricePerModule;
  const currentExtraFee = isExtendedLocation ? extraFee : 0;
  const hasEffects = Object.values(effects).some(v => v);
  const currentEffectsCost = hasEffects ? effectsCost : 0;
  const totalPrice = pistaCost + monogramTotalCost + lonaTotalCost + currentExtraFee + currentEffectsCost;

  const resetForm = () => {
    setEditingId(null);
    setClientName('');
    setClientPhone('');
    setEventDate('');
    setVenueName('');
    setFloorLevel('Planta Baja');
    setMonogramColor('Ninguno');
    setMonogramWidth(1.5);
    setMonogramLength(1.5);
    setLonaPricePerM2(150);
    setPreviewImage(null);
    setImageScale(90);
    setImageCover(false);
    setImageRotation(0);
    setIsExtendedLocation(false);
    setExtraFee(0);
    setEffects({ niebla: false, chisperos: false, fuegos: false, otros: false });
    setOtrosDetail('');
    setEffectsCost(0);
    setAdvancePayment(0);
  };

  const handleEffectChange = (effectName) => {
    setEffects(prev => ({ ...prev, [effectName]: !prev[effectName] }));
  };

  const handleAddRental = async (e) => {
    e.preventDefault();
    if (!clientName || !eventDate) return;

    const rentalId = editingId ? editingId : Date.now().toString();
    const rentalData = {
      id: rentalId,
      clientName,
      clientPhone,
      eventDate,
      modulesWidth,
      modulesLength,
      widthMeters,
      lengthMeters,
      totalModules,
      material,
      monogramColor,
      monogramWidth: hasMonogram ? monogramWidth : 0,
      monogramLength: hasMonogram ? monogramLength : 0,
      monogramArea,
      monogramPricePerM2,
      monogramTotalCost,
      lonaPricePerM2: material === 'Lona Impresa' ? lonaPricePerM2 : 0,
      lonaTotalCost,
      trackArea,
      venueName,
      floorLevel,
      isExtendedLocation,
      extraFee: isExtendedLocation ? extraFee : 0,
      effects,
      otrosDetail,
      effectsCost: hasEffects ? effectsCost : 0,
      previewImage,
      imageScale,
      imageCover,
      imageRotation,
      totalPrice,
      advancePayment: advancePayment || 0,
      status: 'Pendiente'
    };

    if (user && db) {
      const docRef = doc(db, 'artifacts', appId, 'users', user.uid, 'rentals', rentalId);
      await setDoc(docRef, rentalData);
    } else {
      if (editingId) {
        setRentals(rentals.map(r => r.id === editingId ? rentalData : r));
      } else {
        setRentals([...rentals, rentalData]);
      }
    }
    resetForm();
  };

  const handleEditRental = (rental) => {
    setEditingId(rental.id);
    setClientName(rental.clientName);
    setClientPhone(rental.clientPhone || '');
    setEventDate(rental.eventDate);
    setModulesWidth(rental.modulesWidth);
    setModulesLength(rental.modulesLength);
    setMaterial(rental.material);
    setMonogramColor(rental.monogramColor);
    setVenueName(rental.venueName || '');
    setFloorLevel(rental.floorLevel);
    setMonogramWidth(rental.monogramWidth || 1.5);
    setMonogramLength(rental.monogramLength || 1.5);
    setMonogramPricePerM2(rental.monogramPricePerM2 || 350);
    setLonaPricePerM2(rental.lonaPricePerM2 || 150);
    setIsExtendedLocation(rental.isExtendedLocation || false);
    setExtraFee(rental.extraFee || 0);
    setEffects(rental.effects || { niebla: false, chisperos: false, fuegos: false, otros: false });
    setOtrosDetail(rental.otrosDetail || '');
    setEffectsCost(rental.effectsCost || 0);
    setPreviewImage(rental.previewImage || null);
    setImageScale(rental.imageScale || 90);
    setImageCover(rental.imageCover || false);
    setImageRotation(rental.imageRotation || 0);
    setAdvancePayment(rental.advancePayment || 0);
    window.scrollTo({ top: 0, behavior: 'smooth' });
    const [year, month] = rental.eventDate.split('-');
    setCurrentCalendarDate(new Date(parseInt(year), parseInt(month) - 1, 1));
  };

  const handleDeleteRental = async (id) => {
    if (user && db) {
      const docRef = doc(db, 'artifacts', appId, 'users', user.uid, 'rentals', id);
      await deleteDoc(docRef);
    } else {
      setRentals(rentals.filter(rental => rental.id !== id));
    }
  };

  const handleExportPDF = (rental) => {
    const printWindow = window.open('', '_blank');
    const logoHtml = businessLogo ? `<img src="${businessLogo}" style="max-height: 70px; margin-right: 20px; object-fit: contain; border-radius: 4px;" />` : '';

    const hasRentalEffects = rental.effects && Object.values(rental.effects).some(v => v);
    let effectsListStr = '';
    if (hasRentalEffects) {
       const list = [];
       if (rental.effects.niebla) list.push('Niebla baja');
       if (rental.effects.chisperos) list.push('Chisperos');
       if (rental.effects.fuegos) list.push('Fuegos artificiales');
       if (rental.effects.otros) list.push(`Otros (${rental.otrosDetail || 'Específico'})`);
       effectsListStr = list.join(', ');
    }

    const maxDim = 200;
    let pWidth = maxDim;
    let pHeight = maxDim;
    if (rental.modulesWidth > rental.modulesLength) {
        pHeight = maxDim * (rental.modulesLength / rental.modulesWidth);
    } else {
        pWidth = maxDim * (rental.modulesWidth / rental.modulesLength);
    }
    
    const getBgColor = (mat) => {
        switch(mat) {
          case 'Charol Blanco': return '#ffffff';
          case 'Charol Negro': return '#111827';
          case 'Lona Impresa': return '#dbeafe';
          case 'Pintada a mano': return '#fef3c7';
          default: return '#ffffff';
        }
    };

    const printContent = `
      <!DOCTYPE html>
      <html>
        <head>
          <title>Nota de Renta - ${rental.clientName}</title>
          <style>
            body { font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif; padding: 40px; color: #1f2937; line-height: 1.6; max-width: 800px; margin: 0 auto; }
            .header { border-bottom: 2px solid #000000; padding-bottom: 20px; margin-bottom: 30px; display: flex; align-items: center; }
            .header-text { flex-grow: 1; }
            .title { font-size: 28px; font-weight: 900; color: #000000; margin: 0; text-transform: uppercase; }
            .subtitle { color: #6b7280; font-size: 14px; margin-top: 5px; }
            .section-title { font-size: 18px; font-weight: bold; color: #000000; margin-top: 25px; border-bottom: 1px solid #e5e7eb; padding-bottom: 5px; margin-bottom: 15px;}
            .grid { display: grid; grid-template-columns: 1fr 1fr; gap: 15px; }
            .item { margin-bottom: 10px; }
            .label { font-weight: 600; color: #6b7280; font-size: 12px; display: block; text-transform: uppercase; letter-spacing: 0.05em; }
            .value { font-size: 16px; font-weight: 500; color: #111827; }
            .total-box { margin-top: 30px; background-color: #f8fafc; border: 1px solid #e2e8f0; padding: 20px; border-radius: 8px; text-align: right; }
            .total-label { font-size: 16px; color: #4b5563; }
            .total-value { font-size: 28px; font-weight: 900; color: #000000; }
            .preview-container { display: flex; flex-direction: column; align-items: center; margin-top: 30px; margin-bottom: 20px; }
            .preview-box { position: relative; width: ${pWidth}px; height: ${pHeight}px; background-color: ${getBgColor(rental.material)}; border: 3px solid #4b5563; border-radius: 4px; box-shadow: 0 4px 6px -1px rgba(0, 0, 0, 0.1); display: flex; align-items: center; justify-content: center; overflow: hidden; }
            .measure-w { position: absolute; top: -25px; left: 0; width: 100%; text-align: center; font-size: 13px; font-weight: bold; color: #374151; }
            .measure-h { position: absolute; left: -50px; top: 0; height: 100%; display: flex; align-items: center; justify-content: center; font-size: 13px; font-weight: bold; color: #374151; }
            .measure-h span { transform: rotate(-90deg); white-space: nowrap; }
            .preview-label { margin-top: 15px; font-size: 14px; font-weight: bold; color: #6b7280; }
            .clauses { font-size: 12px; color: #4b5563; padding-left: 20px; margin-top: 10px; }
            .clauses li { margin-bottom: 6px; text-align: justify; }
            @media print { body { -webkit-print-color-adjust: exact; print-color-adjust: exact; } }
          </style>
        </head>
        <body>
          <div class="header">
            ${logoHtml}
            <div class="header-text">
              <div class="title">Renta de Pista Personalizada</div>
              <div class="subtitle">Folio: #${rental.id.slice(-6)} | Fecha de registro: ${new Date().toLocaleDateString('es-MX')}</div>
            </div>
          </div>
          
          <div class="section-title">Datos del Cliente y Evento</div>
          <div class="grid">
            <div class="item">
              <span class="label">Cliente</span>
              <span class="value">${rental.clientName}</span>
            </div>
            <div class="item">
              <span class="label">Teléfono Celular</span>
              <span class="value">${rental.clientPhone || 'No registrado'}</span>
            </div>
            <div class="item">
              <span class="label">Fecha del Evento</span>
              <span class="value">${new Date(rental.eventDate).toLocaleDateString('es-MX', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric', timeZone: 'UTC' })}</span>
            </div>
            <div class="item">
              <span class="label">Lugar / Salón</span>
              <span class="value">${rental.venueName || 'No especificado'} (${rental.floorLevel})</span>
            </div>
          </div>

          <div class="section-title">Detalles de la Pista</div>
          <div class="grid">
            <div class="item">
              <span class="label">Dimensiones</span>
              <span class="value">${rental.widthMeters}m x ${rental.lengthMeters}m</span>
            </div>
            <div class="item">
              <span class="label">Material / Acabado</span>
              <span class="value">${rental.material}</span>
            </div>
            ${rental.material === 'Lona Impresa' ? `
            <div class="item">
              <span class="label">Lona Impresa</span>
              <span class="value">${rental.trackArea.toFixed(2)} m² ($${rental.lonaTotalCost.toLocaleString()})</span>
            </div>` : ''}
          </div>

          <div class="section-title">Monograma / Personalización</div>
          <div class="grid">
            <div class="item">
              <span class="label">Color de Vinil</span>
              <span class="value">${rental.monogramColor}</span>
            </div>
            ${rental.monogramColor !== 'Ninguno' ? `
            <div class="item">
              <span class="label">Costo</span>
              <span class="value">$${rental.monogramTotalCost.toLocaleString()} MXN</span>
            </div>` : ''}
            ${hasRentalEffects ? `
            <div class="item" style="grid-column: 1 / -1;">
              <span class="label">Efectos Especiales</span>
              <span class="value">${effectsListStr}</span>
            </div>` : ''}
          </div>

          <div class="section-title">Vista Previa de la Pista</div>
          <div class="preview-container">
            <div class="preview-box">
              ${rental.previewImage ? `
              <div style="position: absolute; top: 0; left: 0; right: 0; bottom: 0; display: flex; align-items: center; justify-content: center; z-index: 10; padding: ${rental.imageCover ? '2px' : '8px'};">
                <img src="${rental.previewImage}" style="${rental.imageCover ? 'width: 100%; height: 100%; object-fit: cover;' : `width: ${rental.imageScale}%; max-height: ${rental.imageScale}%; object-fit: contain;`} opacity: 0.9; transform: rotate(${rental.imageRotation || 0}deg);" />
              </div>
              ` : ''}
              <div class="measure-w">↔ ${rental.widthMeters}m</div>
              <div class="measure-h"><span>↕ ${rental.lengthMeters}m</span></div>
            </div>
            <div class="preview-label">Área total: ${rental.trackArea?.toFixed(2) || (rental.widthMeters * rental.lengthMeters).toFixed(2)} m² | Material: ${rental.material}</div>
          </div>

          <div class="total-box">
            ${hasRentalEffects ? `
            <div style="display: flex; justify-content: space-between; font-size: 14px; margin-bottom: 8px; color: #4b5563;">
              <span>Paquete de Efectos Especiales:</span>
              <span>$${(rental.effectsCost || 0).toLocaleString()} MXN</span>
            </div>
            ` : ''}
            ${rental.isExtendedLocation ? `
            <div style="display: flex; justify-content: space-between; font-size: 14px; margin-bottom: 8px; color: #4b5563;">
              <span>Cargo por Traslado/Hospedaje:</span>
              <span>$${rental.extraFee.toLocaleString()} MXN</span>
            </div>
            ` : ''}
            <span class="total-label">Costo Total a Cobrar:</span>
            <div class="total-value">$${rental.totalPrice.toLocaleString()} MXN</div>
            
            ${rental.advancePayment > 0 ? `
            <div style="display: flex; justify-content: space-between; font-size: 16px; margin-top: 15px; padding-top: 15px; border-top: 1px dashed #cbd5e1; color: #166534;">
              <span>Anticipo Pagado:</span>
              <span>-$${rental.advancePayment.toLocaleString()} MXN</span>
            </div>
            <div style="display: flex; justify-content: space-between; font-size: 20px; font-weight: bold; margin-top: 10px; color: #b91c1c;">
              <span>Saldo Pendiente a Pagar:</span>
              <span>$${Math.max(0, rental.totalPrice - rental.advancePayment).toLocaleString()} MXN</span>
            </div>
            ` : ''}
          </div>
          
          <div class="section-title">Cláusulas / Políticas de Renta</div>
          <ul class="clauses">
            <li><strong>Anticipo:</strong> Separa su fecha con $500 pesos.</li>
            <li><strong>Diseño:</strong> Para efecto de diseño es necesario que el cliente proporcione toda la información a incluir.</li>
            <li><strong>Referencia Visual:</strong> Toda imagen digital enviada como muestra es una referencia y/o apoyo visual, el color puede variar dependiendo de la resolución del monitor o pantalla móvil en que se visualice.</li>
            <li><strong>Cancelaciones:</strong> En el caso de cancelación no hay devolución de dinero, se puede reagendar a una fecha libre si el evento no se ha realizado, se debe informar máximo 15 días antes del evento.</li>
          </ul>

          <script>
            setTimeout(() => {
              window.print();
              window.close();
            }, 500);
          </script>
        </body>
      </html>
    `;
    printWindow.document.write(printContent);
    printWindow.document.close();
  };

  const compressImage = (file, callback) => {
    const reader = new FileReader();
    reader.readAsDataURL(file);
    reader.onload = (event) => {
      const img = new Image();
      img.src = event.target.result;
      img.onload = () => {
        const canvas = document.createElement('canvas');
        const MAX_WIDTH = 800;
        const MAX_HEIGHT = 800;
        let width = img.width;
        let height = img.height;
        if (width > height) {
          if (width > MAX_WIDTH) {
            height *= MAX_WIDTH / width;
            width = MAX_WIDTH;
          }
        } else {
          if (height > MAX_HEIGHT) {
            width *= MAX_HEIGHT / height;
            height = MAX_HEIGHT;
          }
        }
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        ctx.drawImage(img, 0, 0, width, height);
        callback(canvas.toDataURL('image/jpeg', 0.7)); 
      };
    };
  };

  const handleImageUpload = (e) => {
    const file = e.target.files[0];
    if (file) compressImage(file, (base64) => setPreviewImage(base64));
  };

  const handleLogoUpload = (e) => {
    const file = e.target.files[0];
    if (file) {
      compressImage(file, async (base64) => {
        setBusinessLogo(base64);
        localStorage.setItem('pistas_logo_fixed', base64);
        if (user && db) {
          const docRef = doc(db, 'artifacts', appId, 'users', user.uid, 'settings', 'general');
          await setDoc(docRef, { businessLogo: base64 }, { merge: true });
        }
      });
    }
  };

  const getMaterialColor = (mat) => {
    switch(mat) {
      case 'Charol Blanco': return 'bg-white border-gray-300';
      case 'Charol Negro': return 'bg-gray-900 border-gray-700';
      case 'Lona Impresa': return 'bg-blue-100 border-blue-300 bg-[url("data:image/svg+xml,%3Csvg width=\'20\' height=\'20\' viewBox=\'0 0 20 20\' xmlns=\'http://www.w3.org/2000/svg\'%3E%3Cg fill=\'%239C92AC\' fill-opacity=\'0.4\' fill-rule=\'evenodd\'%3E%3Ccircle cx=\'3\' cy=\'3\' r=\'3\'/%3E%3Ccircle cx=\'13\' cy=\'13\' r=\'3\'/%3E%3C/g%3E%3C/svg%3E")]';
      case 'Pintada a mano': return 'bg-amber-100 border-amber-300 bg-[url("data:image/svg+xml,%3Csvg width=\'10\' height=\'10\' viewBox=\'0 0 10 10\' xmlns=\'http://www.w3.org/2000/svg\'%3E%3Cpath d=\'M0 0h10v10H0z\' fill=\'%23fcd34d\' fill-opacity=\'0.2\'/%3E%3C/svg%3E")]';
      default: return 'bg-white';
    }
  };

  const daysOfWeek = ['Dom', 'Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb'];
  const monthNames = ['Enero', 'Febrero', 'Marzo', 'Abril', 'Mayo', 'Junio', 'Julio', 'Agosto', 'Septiembre', 'Octubre', 'Noviembre', 'Diciembre'];

  const getDaysInMonth = (date) => {
    const year = date.getFullYear();
    const month = date.getMonth();
    const daysInMonth = new Date(year, month + 1, 0).getDate();
    const firstDayOfMonth = new Date(year, month, 1).getDay();
    return { daysInMonth, firstDayOfMonth };
  };

  const prevMonth = () => {
    setCurrentCalendarDate(new Date(currentCalendarDate.getFullYear(), currentCalendarDate.getMonth() - 1, 1));
  };

  const nextMonth = () => {
    setCurrentCalendarDate(new Date(currentCalendarDate.getFullYear(), currentCalendarDate.getMonth() + 1, 1));
  };

  const renderCalendarDays = () => {
    const { daysInMonth, firstDayOfMonth } = getDaysInMonth(currentCalendarDate);
    const year = currentCalendarDate.getFullYear();
    const month = currentCalendarDate.getMonth();
    const blanks = Array.from({ length: firstDayOfMonth });
    const days = Array.from({ length: daysInMonth }, (_, i) => i + 1);

    const todayStr = () => {
      const today = new Date();
      return `${today.getFullYear()}-${(today.getMonth() + 1).toString().padStart(2, '0')}-${today.getDate().toString().padStart(2, '0')}`;
    };

    return (
      <>
        {blanks.map((_, i) => (
          <div key={`blank-${i}`} className="bg-gray-50/50 border border-gray-100 rounded-md min-h-[70px]"></div>
        ))}
        {days.map((day) => {
          const dateStr = `${year}-${(month + 1).toString().padStart(2, '0')}-${day.toString().padStart(2, '0')}`;
          const dayRentals = rentals.filter(r => r.eventDate === dateStr);
          const hasEvent = dayRentals.length > 0;
          const isToday = dateStr === todayStr();

          return (
            <div 
              key={day} 
              className={`min-h-[70px] border rounded-md p-1.5 flex flex-col transition-all duration-200 ${
                hasEvent ? 'bg-indigo-50 border-indigo-200 shadow-sm' : 
                isToday ? 'bg-blue-50 border-blue-300' : 'bg-white border-gray-200 hover:bg-gray-50'
              }`}
            >
              <span className={`text-xs font-bold mb-1 w-6 h-6 flex items-center justify-center rounded-full ${
                isToday ? 'bg-blue-600 text-white' : hasEvent ? 'text-indigo-800' : 'text-gray-600'
              }`}>
                {day}
              </span>
              <div className="flex-1 flex flex-col gap-1 overflow-y-auto w-full no-scrollbar">
                {dayRentals.map(rental => (
                  <div 
                    key={rental.id} 
                    className="text-[9px] font-medium leading-tight bg-indigo-600 text-white px-1.5 py-0.5 rounded shadow-sm truncate cursor-pointer hover:bg-indigo-700"
                    title={`${rental.clientName} - ${rental.venueName || 'Sin ubicación'}`}
                    onClick={() => handleEditRental(rental)}
                  >
                    {rental.clientName}
                  </div>
                ))}
              </div>
            </div>
          );
        })}
      </>
    );
  };

  // PANTALLA DE CARGA INICIAL
  if (isCheckingAuth) {
    return <div className="min-h-screen flex items-center justify-center bg-gray-50 text-indigo-600 font-medium">Cargando sistema...</div>;
  }

  // =====================================================================
  // PANTALLA DE LOGIN (Solo visible si no estás en Canvas y no has iniciado sesión)
  // =====================================================================
  if (!user && !isAiEnvironment) {
    if (!firebaseConfig) {
      return (
        <div className="min-h-screen flex items-center justify-center bg-gray-50 p-4 text-center">
          <div className="bg-white p-8 rounded-xl shadow-lg max-w-md border border-gray-200">
            <CheckCircle2 className="w-12 h-12 text-yellow-500 mx-auto mb-4" />
            <h2 className="text-xl font-bold text-gray-900 mb-2">Falta Configurar Firebase</h2>
            <p className="text-gray-600 text-sm">Debes pegar tu configuración de Firebase en las primeras líneas del código (en la variable `miConfiguracion`) para poder usar el inicio de sesión.</p>
          </div>
        </div>
      );
    }

    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50 px-4 sm:px-6 lg:px-8">
        <div className="max-w-md w-full space-y-8 bg-white p-8 rounded-xl shadow-lg border border-gray-200">
          <div className="text-center">
            <div className="mx-auto h-16 w-16 bg-indigo-100 rounded-full flex items-center justify-center mb-4">
              <Lock className="h-8 w-8 text-indigo-600" />
            </div>
            <h2 className="text-3xl font-extrabold text-gray-900">Acceso Privado</h2>
            <p className="mt-2 text-sm text-gray-600">Control de Rentas de Pistas</p>
          </div>
          <form className="mt-8 space-y-6" onSubmit={handleLogin}>
            {loginError && (
              <div className="bg-red-50 text-red-600 text-sm p-3 rounded-lg border border-red-100 text-center">
                {loginError}
              </div>
            )}
            <div className="space-y-4 rounded-md shadow-sm">
              <div>
                <label className="sr-only">Correo electrónico</label>
                <input
                  type="email"
                  required
                  className="appearance-none rounded-lg relative block w-full px-3 py-3 border border-gray-300 placeholder-gray-500 text-gray-900 focus:outline-none focus:ring-indigo-500 focus:border-indigo-500 focus:z-10 sm:text-sm"
                  placeholder="Correo electrónico"
                  value={loginEmail}
                  onChange={(e) => setLoginEmail(e.target.value)}
                />
              </div>
              <div>
                <label className="sr-only">Contraseña</label>
                <input
                  type="password"
                  required
                  className="appearance-none rounded-lg relative block w-full px-3 py-3 border border-gray-300 placeholder-gray-500 text-gray-900 focus:outline-none focus:ring-indigo-500 focus:border-indigo-500 focus:z-10 sm:text-sm"
                  placeholder="Contraseña"
                  value={loginPassword}
                  onChange={(e) => setLoginPassword(e.target.value)}
                />
              </div>
            </div>

            <div>
              <button
                type="submit"
                disabled={isLoadingAuth}
                className="group relative w-full flex justify-center py-3 px-4 border border-transparent text-sm font-bold rounded-lg text-white bg-indigo-600 hover:bg-indigo-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-indigo-500 transition-colors"
              >
                {isLoadingAuth ? 'Verificando...' : 'Ingresar'}
              </button>
            </div>
          </form>
        </div>
      </div>
    );
  }

  // =====================================================================
  // APLICACIÓN PRINCIPAL
  // =====================================================================
  return (
    <div className="min-h-screen bg-gray-50 font-sans text-gray-800">
      <header className="bg-white text-gray-900 shadow-sm border-b border-gray-200 sticky top-0 z-50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4 flex items-center justify-between">
          <div className="flex items-center space-x-3">
            <label className="cursor-pointer group relative flex-shrink-0" title={businessLogo ? "Cambiar logo" : "Subir logo"}>
              {businessLogo ? (
                <img src={businessLogo} alt="Logo Negocio" className="w-10 h-10 object-contain bg-white rounded p-0.5 shadow-sm border border-gray-200" />
              ) : (
                <div className="w-10 h-10 bg-gray-100 rounded flex items-center justify-center hover:bg-gray-200 transition border border-gray-300 border-dashed">
                  <Upload className="w-5 h-5 text-gray-400" />
                </div>
              )}
              <input type="file" accept=".png,.jpg,.jpeg" className="hidden" onChange={handleLogoUpload} />
            </label>
            <h1 className="text-xl sm:text-2xl font-black tracking-tight text-black">Renta de Pista Personalizada</h1>
          </div>
          <div className="flex items-center space-x-3">
            {user && (
              <span className="hidden sm:flex items-center text-xs font-medium bg-green-100 text-green-700 px-2.5 py-1 rounded-full border border-green-200">
                <Cloud className="w-3.5 h-3.5 mr-1" /> Conectado
              </span>
            )}
            <div className="text-sm font-medium bg-gray-100 text-gray-700 px-3 py-1 rounded-full hidden sm:block border border-gray-200">
              {rentals.length} Eventos
            </div>
            {/* Botón de Logout (Solo visible fuera del Canvas de IA) */}
            {!isAiEnvironment && (
              <button 
                onClick={handleLogout}
                className="flex items-center text-sm font-medium bg-red-50 text-red-600 px-3 py-1.5 rounded-full hover:bg-red-100 border border-red-200 transition-colors"
              >
                <LogOut className="w-4 h-4 mr-1" /> Salir
              </button>
            )}
          </div>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 grid grid-cols-1 lg:grid-cols-12 gap-8">
        
        {/* Panel Izquierdo: Formulario */}
        <div className="lg:col-span-4 space-y-6">
          <div className="bg-white rounded-xl shadow-sm border border-gray-200 overflow-hidden sticky top-24">
            <div className={`px-6 py-4 border-b border-gray-200 transition-colors ${editingId ? 'bg-blue-50' : 'bg-gray-50'}`}>
              <h2 className="text-lg font-semibold text-gray-800 flex items-center">
                {editingId ? <Edit className="w-5 h-5 mr-2 text-blue-600" /> : <Plus className="w-5 h-5 mr-2 text-indigo-600" />}
                {editingId ? 'Editar Renta' : 'Nueva Renta'}
              </h2>
            </div>
            
            <form onSubmit={handleAddRental} className="p-6 space-y-5">
              <div className="space-y-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Cliente / Evento</label>
                  <div className="relative">
                    <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none"><User className="h-5 w-5 text-gray-400" /></div>
                    <input type="text" required value={clientName} onChange={(e) => setClientName(e.target.value)} className="block w-full pl-10 pr-3 py-2 border border-gray-300 rounded-lg focus:ring-indigo-500 focus:border-indigo-500 sm:text-sm" placeholder="Nombre del cliente" />
                  </div>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Teléfono Celular</label>
                  <div className="relative">
                    <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none"><Phone className="h-5 w-5 text-gray-400" /></div>
                    <input type="tel" value={clientPhone} onChange={(e) => setClientPhone(e.target.value)} className="block w-full pl-10 pr-3 py-2 border border-gray-300 rounded-lg focus:ring-indigo-500 focus:border-indigo-500 sm:text-sm" placeholder="Ej. 55 1234 5678" />
                  </div>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Fecha del Evento</label>
                  <div className="relative">
                    <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none"><Calendar className="h-5 w-5 text-gray-400" /></div>
                    <input type="date" required value={eventDate} onChange={(e) => setEventDate(e.target.value)} className="block w-full pl-10 pr-3 py-2 border border-gray-300 rounded-lg focus:ring-indigo-500 focus:border-indigo-500 sm:text-sm" />
                  </div>
                </div>
              </div>

              <hr className="border-gray-200" />

              <div className="space-y-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Salón / Lugar</label>
                  <div className="relative">
                    <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none"><MapPin className="h-5 w-5 text-gray-400" /></div>
                    <input type="text" value={venueName} onChange={(e) => setVenueName(e.target.value)} className="block w-full pl-10 pr-3 py-2 border border-gray-300 rounded-lg focus:ring-indigo-500 focus:border-indigo-500 sm:text-sm" placeholder="Nombre del salón (Opcional)" />
                  </div>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1 flex items-center"><Layers className="w-4 h-4 mr-1 text-gray-500" /> Nivel de Instalación</label>
                  <select value={floorLevel} onChange={(e) => setFloorLevel(e.target.value)} className="block w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-indigo-500 focus:border-indigo-500 sm:text-sm">
                    <option value="Planta Baja">Planta Baja</option>
                    <option value="1er Piso">1er Piso</option>
                    <option value="2do Piso">2do Piso</option>
                    <option value="3er Piso o más">3er Piso o más</option>
                  </select>
                </div>

                <div className="pt-2">
                  <label className="flex items-center space-x-2 text-sm text-gray-700 cursor-pointer">
                    <input type="checkbox" checked={isExtendedLocation} onChange={(e) => setIsExtendedLocation(e.target.checked)} className="rounded text-indigo-600 focus:ring-indigo-500" />
                    <span className="font-medium flex items-center"><Truck className="w-4 h-4 mr-1 text-gray-500" /> Ubicación Extendida (Fuera de zona)</span>
                  </label>
                  {isExtendedLocation && (
                    <div className="mt-3 bg-gray-50 p-3 rounded-lg border border-gray-200">
                      <label className="block text-xs font-semibold text-gray-700 mb-1">Cobro Extra (Traslado/Hospedaje) $</label>
                      <input type="number" min="0" value={extraFee} onChange={(e) => setExtraFee(parseFloat(e.target.value) || 0)} className="block w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-indigo-500 focus:border-indigo-500 sm:text-sm" />
                    </div>
                  )}
                </div>
              </div>

              <hr className="border-gray-200" />

              <div>
                <h3 className="text-sm font-semibold text-gray-800 mb-3 flex items-center"><Ruler className="w-4 h-4 mr-1 text-gray-500" /> Dimensiones de la Pista</h3>
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs text-gray-500 mb-1">Módulos Ancho</label>
                    <input type="number" min="1" value={modulesWidth} onChange={(e) => setModulesWidth(parseInt(e.target.value) || 0)} className="block w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-indigo-500 focus:border-indigo-500 sm:text-sm" />
                    <p className="text-xs text-indigo-600 mt-1 font-medium">{widthMeters} m</p>
                  </div>
                  <div>
                    <label className="block text-xs text-gray-500 mb-1">Módulos Largo</label>
                    <input type="number" min="1" value={modulesLength} onChange={(e) => setModulesLength(parseInt(e.target.value) || 0)} className="block w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-indigo-500 focus:border-indigo-500 sm:text-sm" />
                    <p className="text-xs text-indigo-600 mt-1 font-medium">{lengthMeters} m</p>
                  </div>
                </div>
              </div>

              <div className="space-y-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1 flex items-center"><ImageIcon className="w-4 h-4 mr-1 text-gray-500" /> Material / Acabado</label>
                  <select value={material} onChange={(e) => setMaterial(e.target.value)} className="block w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-indigo-500 focus:border-indigo-500 sm:text-sm">
                    <option value="Charol Blanco">Charol Blanco</option>
                    <option value="Charol Negro">Charol Negro</option>
                    <option value="Lona Impresa">Lona Impresa Personalizada</option>
                    <option value="Pintada a mano">Pintada a mano</option>
                  </select>
                  {material === 'Lona Impresa' && (
                    <div className="mt-3 bg-blue-50 p-3 rounded-lg border border-blue-200 flex items-center justify-between">
                      <div><label className="block text-xs font-semibold text-blue-800 mb-1">Costo Lona por m² ($)</label><p className="text-[10px] text-blue-600">Área a forrar: {trackArea.toFixed(2)} m²</p></div>
                      <div className="w-24"><input type="number" min="0" value={lonaPricePerM2} onChange={(e) => setLonaPricePerM2(parseFloat(e.target.value) || 0)} className="block w-full px-2 py-1.5 border border-blue-300 rounded-md focus:ring-blue-500 focus:border-blue-500 sm:text-sm" /></div>
                    </div>
                  )}
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1 flex items-center"><Type className="w-4 h-4 mr-1 text-gray-500" /> Monograma en Vinil</label>
                  <select value={monogramColor} onChange={(e) => setMonogramColor(e.target.value)} className="block w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-indigo-500 focus:border-indigo-500 sm:text-sm">
                    <option value="Ninguno">Ninguno</option>
                    <option value="Blanco">Blanco</option>
                    <option value="Negro">Negro</option>
                    <option value="Dorado">Dorado</option>
                    <option value="Plata">Plata</option>
                  </select>
                  {monogramColor !== 'Ninguno' && (
                    <div className="mt-3 grid grid-cols-3 gap-3 bg-gray-50 p-3 rounded-lg border border-gray-200">
                      <div><label className="block text-xs text-gray-500 mb-1">Ancho (m)</label><input type="number" step="0.1" min="0" value={monogramWidth} onChange={(e) => setMonogramWidth(parseFloat(e.target.value) || 0)} className="block w-full px-2 py-1.5 border border-gray-300 rounded-md focus:ring-indigo-500 focus:border-indigo-500 sm:text-sm" /></div>
                      <div><label className="block text-xs text-gray-500 mb-1">Alto (m)</label><input type="number" step="0.1" min="0" value={monogramLength} onChange={(e) => setMonogramLength(parseFloat(e.target.value) || 0)} className="block w-full px-2 py-1.5 border border-gray-300 rounded-md focus:ring-indigo-500 focus:border-indigo-500 sm:text-sm" /></div>
                      <div><label className="block text-xs text-gray-500 mb-1">Costo m² ($)</label><input type="number" min="0" value={monogramPricePerM2} onChange={(e) => setMonogramPricePerM2(parseFloat(e.target.value) || 0)} className="block w-full px-2 py-1.5 border border-gray-300 rounded-md focus:ring-indigo-500 focus:border-indigo-500 sm:text-sm" /></div>
                    </div>
                  )}
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Precio por Módulo ($)</label>
                  <div className="relative">
                    <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none"><DollarSign className="h-5 w-5 text-gray-400" /></div>
                    <input type="number" min="0" value={pricePerModule} onChange={(e) => setPricePerModule(parseFloat(e.target.value) || 0)} className="block w-full pl-10 pr-3 py-2 border border-gray-300 rounded-lg focus:ring-indigo-500 focus:border-indigo-500 sm:text-sm" />
                  </div>
                </div>
              </div>

              <hr className="border-gray-200" />

              <div className="space-y-4">
                <h3 className="text-sm font-semibold text-gray-800 mb-3 flex items-center"><Sparkles className="w-4 h-4 mr-1 text-gray-500" /> Efectos Especiales</h3>
                <div className="grid grid-cols-2 gap-3">
                  <label className="flex items-center space-x-2 text-sm text-gray-700 cursor-pointer"><input type="checkbox" checked={effects.niebla} onChange={() => handleEffectChange('niebla')} className="rounded text-indigo-600 focus:ring-indigo-500" /><span>Niebla baja</span></label>
                  <label className="flex items-center space-x-2 text-sm text-gray-700 cursor-pointer"><input type="checkbox" checked={effects.chisperos} onChange={() => handleEffectChange('chisperos')} className="rounded text-indigo-600 focus:ring-indigo-500" /><span>Chisperos</span></label>
                  <label className="flex items-center space-x-2 text-sm text-gray-700 cursor-pointer"><input type="checkbox" checked={effects.fuegos} onChange={() => handleEffectChange('fuegos')} className="rounded text-indigo-600 focus:ring-indigo-500" /><span>Fuegos artif.</span></label>
                  <label className="flex items-center space-x-2 text-sm text-gray-700 cursor-pointer"><input type="checkbox" checked={effects.otros} onChange={() => handleEffectChange('otros')} className="rounded text-indigo-600 focus:ring-indigo-500" /><span>Otros</span></label>
                </div>
                {effects.otros && (
                  <input type="text" value={otrosDetail} onChange={(e) => setOtrosDetail(e.target.value)} placeholder="Especificar otro efecto..." className="block w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-indigo-500 focus:border-indigo-500 sm:text-sm mt-2" />
                )}
                {hasEffects && (
                  <div className="mt-3 bg-purple-50 p-3 rounded-lg border border-purple-200">
                    <label className="block text-xs font-semibold text-purple-800 mb-1">Costo Total de Efectos Especiales ($)</label>
                    <input type="number" min="0" value={effectsCost} onChange={(e) => setEffectsCost(parseFloat(e.target.value) || 0)} className="block w-full px-3 py-2 border border-purple-300 rounded-md focus:ring-purple-500 focus:border-purple-500 sm:text-sm" />
                  </div>
                )}
              </div>

              <hr className="border-gray-200" />
              
              <div className="space-y-4">
                <h3 className="text-sm font-semibold text-gray-800 mb-3 flex items-center"><DollarSign className="w-4 h-4 mr-1 text-gray-500" /> Anticipo / Separación</h3>
                <div className="bg-green-50 p-3 rounded-lg border border-green-200">
                  <label className="block text-xs font-semibold text-green-800 mb-1">Anticipo pagado ($)</label>
                  <input type="number" min="0" value={advancePayment} onChange={(e) => setAdvancePayment(parseFloat(e.target.value) || 0)} className="block w-full px-3 py-2 border border-green-300 rounded-md focus:ring-green-500 focus:border-green-500 sm:text-sm" placeholder="Ej. 500" />
                </div>
              </div>

              <hr className="border-gray-200" />

              <div className="bg-indigo-50 p-4 rounded-lg border border-indigo-100">
                <div className="flex justify-between items-center mb-2"><span className="text-sm text-indigo-800">Total Módulos:</span><span className="font-bold text-indigo-900">{totalModules} pzas (${pistaCost.toLocaleString()})</span></div>
                <div className="flex justify-between items-center mb-2"><span className="text-sm text-indigo-800">Medida Final:</span><span className="font-bold text-indigo-900">{widthMeters}m x {lengthMeters}m</span></div>
                {material === 'Lona Impresa' && <div className="flex justify-between items-center mb-2"><span className="text-sm text-indigo-800">Lona ({trackArea.toFixed(2)}m²):</span><span className="font-bold text-indigo-900">+${lonaTotalCost.toLocaleString()}</span></div>}
                {hasMonogram && <div className="flex justify-between items-center mb-2"><span className="text-sm text-indigo-800">Monograma ({monogramArea.toFixed(2)}m²):</span><span className="font-bold text-indigo-900">+${monogramTotalCost.toLocaleString()}</span></div>}
                {hasEffects && <div className="flex justify-between items-center mb-2 text-indigo-800"><span className="text-sm flex items-center"><Sparkles className="w-4 h-4 mr-1" /> Efectos:</span><span className="font-bold text-indigo-900">+${effectsCost.toLocaleString()}</span></div>}
                {isExtendedLocation && <div className="flex justify-between items-center mb-2 text-indigo-800"><span className="text-sm flex items-center"><Truck className="w-4 h-4 mr-1" /> Traslado:</span><span className="font-bold text-indigo-900">+${extraFee.toLocaleString()}</span></div>}
                
                <div className="flex justify-between items-center pt-2 border-t border-indigo-200 mt-2">
                  <span className="text-sm font-semibold text-indigo-800">Costo Total:</span>
                  <span className="text-xl font-black text-indigo-700">${totalPrice.toLocaleString()}</span>
                </div>
                
                {advancePayment > 0 && (
                  <>
                    <div className="flex justify-between items-center mt-2"><span className="text-sm text-green-700">Anticipo:</span><span className="font-bold text-green-800">-${advancePayment.toLocaleString()}</span></div>
                    <div className="flex justify-between items-center pt-2 border-t border-indigo-200 mt-2"><span className="text-sm font-bold text-red-700">Saldo a Pagar:</span><span className="text-lg font-black text-red-700">${Math.max(0, totalPrice - advancePayment).toLocaleString()}</span></div>
                  </>
                )}
              </div>

              {editingId ? (
                <div className="flex space-x-3">
                  <button type="button" onClick={resetForm} className="w-1/3 flex justify-center py-3 px-4 border border-gray-300 rounded-lg shadow-sm text-sm font-medium text-gray-700 bg-white hover:bg-gray-50 focus:outline-none transition-colors">Cancelar</button>
                  <button type="submit" className="w-2/3 flex justify-center py-3 px-4 border border-transparent rounded-lg shadow-sm text-sm font-medium text-white bg-blue-600 hover:bg-blue-700 focus:outline-none transition-colors">Actualizar</button>
                </div>
              ) : (
                <button type="submit" className="w-full flex justify-center py-3 px-4 border border-transparent rounded-lg shadow-sm text-sm font-medium text-white bg-indigo-600 hover:bg-indigo-700 focus:outline-none transition-colors">Guardar Renta</button>
              )}
            </form>
          </div>
        </div>

        {/* Panel Derecho: Vista Previa, Calendario y Lista */}
        <div className="lg:col-span-8 space-y-6">
          <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6 flex flex-col min-h-[300px] overflow-hidden relative">
            <div className="flex justify-between items-start mb-6 w-full">
              <h3 className="text-sm font-bold text-gray-400 uppercase tracking-wider mt-2">Vista Previa de Cuadrícula</h3>
              <div className="flex flex-col items-end space-y-3 z-10">
                <div className="flex items-center space-x-3">
                  {previewImage && <button onClick={() => { setPreviewImage(null); setImageScale(90); setImageCover(false); }} className="text-xs font-medium text-red-600 hover:text-red-800 transition-colors">Quitar Diseño</button>}
                  <label className="cursor-pointer text-xs bg-indigo-50 text-indigo-700 px-3 py-1.5 rounded-md border border-indigo-200 hover:bg-indigo-100 flex items-center transition-colors shadow-sm font-medium">
                    <Upload className="w-4 h-4 mr-1.5" />{previewImage ? 'Cambiar Imagen' : 'Cargar Diseño (JPG/PNG)'}
                    <input type="file" accept=".jpg,.jpeg,.png" className="hidden" onChange={handleImageUpload} />
                  </label>
                </div>
                {previewImage && (
                  <div className="flex flex-col sm:flex-row items-end sm:items-center space-y-2 sm:space-y-0 sm:space-x-4 bg-gray-50 px-3 py-2 rounded-lg border border-gray-200">
                    <label className="flex items-center space-x-2 text-xs text-gray-700 cursor-pointer"><input type="checkbox" checked={imageCover} onChange={(e) => setImageCover(e.target.checked)} className="rounded text-indigo-600 focus:ring-indigo-500" /><span>Cubrir toda la pista</span></label>
                    {!imageCover && (
                      <div className="flex items-center space-x-2 text-xs text-gray-700 border-l border-gray-300 pl-4">
                        <span>Tamaño:</span><input type="range" min="10" max="100" value={imageScale} onChange={(e) => setImageScale(parseInt(e.target.value))} className="w-20 sm:w-24 accent-indigo-600" /><span className="w-8 text-right font-medium">{imageScale}%</span>
                      </div>
                    )}
                    <button type="button" onClick={() => setImageRotation((prev) => (prev + 90) % 360)} className="flex items-center space-x-1 text-xs text-gray-700 border-l border-gray-300 pl-4 hover:text-indigo-600 transition-colors"><RotateCw className="w-4 h-4" /><span>Girar</span></button>
                  </div>
                )}
              </div>
            </div>
            
            <div className="relative flex flex-col items-center justify-center flex-1 max-w-full overflow-auto p-4 w-full">
              <div className="grid gap-[2px] bg-gray-300 border-[4px] border-gray-400 p-[2px] shadow-lg relative z-0" style={{ gridTemplateColumns: `repeat(${modulesWidth}, minmax(0, 1fr))`, width: 'fit-content' }}>
                {Array.from({ length: Math.min(totalModules, 400) }).map((_, i) => (
                  <div key={i} className={`w-8 h-8 sm:w-10 sm:h-10 md:w-12 md:h-12 flex items-center justify-center text-[8px] sm:text-[10px] text-gray-400/50 border ${getMaterialColor(material)}`}>
                    {material === 'Lona Impresa' ? '★' : ''}
                  </div>
                ))}
                {previewImage && (
                  <div className={`absolute inset-0 flex items-center justify-center pointer-events-none overflow-hidden z-10 ${imageCover ? 'p-[2px]' : 'p-2'}`}>
                    <img src={previewImage} alt="Diseño personalizado" className={imageCover ? "w-full h-full object-cover opacity-90 transition-transform duration-300" : "object-contain drop-shadow-2xl opacity-90 transition-transform duration-300"} style={{...(!imageCover ? { width: `${imageScale}%`, maxHeight: `${imageScale}%` } : {}), transform: `rotate(${imageRotation}deg)`}} />
                  </div>
                )}
              </div>
              <div className="mt-6 flex space-x-6 text-sm text-gray-500">
                <div className="flex items-center"><Ruler className="w-4 h-4 mr-1" /> ↔ {widthMeters}m</div>
                <div className="flex items-center"><Ruler className="w-4 h-4 mr-1" /> ↕ {lengthMeters}m</div>
              </div>
            </div>
          </div>

          <div className="bg-white rounded-xl shadow-sm border border-gray-200 overflow-hidden">
            <div className="bg-gray-50 px-6 py-4 border-b border-gray-200 flex justify-between items-center">
              <h2 className="text-lg font-semibold text-gray-800 flex items-center"><CalendarDays className="w-5 h-5 mr-2 text-indigo-600" /> Calendario de Eventos</h2>
              <div className="flex items-center space-x-4">
                <button onClick={prevMonth} className="p-1.5 rounded-md hover:bg-gray-200 text-gray-600 transition-colors"><ChevronLeft className="w-5 h-5" /></button>
                <span className="font-bold text-gray-800 min-w-[140px] text-center capitalize">{monthNames[currentCalendarDate.getMonth()]} {currentCalendarDate.getFullYear()}</span>
                <button onClick={nextMonth} className="p-1.5 rounded-md hover:bg-gray-200 text-gray-600 transition-colors"><ChevronRight className="w-5 h-5" /></button>
              </div>
            </div>
            <div className="p-4">
              <div className="grid grid-cols-7 gap-1 mb-2">
                {daysOfWeek.map(day => <div key={day} className="text-center text-xs font-bold text-gray-400 py-1 uppercase tracking-wider">{day}</div>)}
              </div>
              <div className="grid grid-cols-7 gap-1">{renderCalendarDays()}</div>
            </div>
          </div>

          <div className="bg-white rounded-xl shadow-sm border border-gray-200 overflow-hidden">
            <div className="bg-gray-50 px-6 py-4 border-b border-gray-200"><h2 className="text-lg font-semibold text-gray-800">Próximos Eventos en Lista</h2></div>
            {rentals.length === 0 ? (
              <div className="p-12 text-center text-gray-500"><Package className="w-12 h-12 mx-auto text-gray-300 mb-3" /><p>No hay rentas programadas.</p></div>
            ) : (
              <div className="divide-y divide-gray-200 max-h-[400px] overflow-y-auto">
                {[...rentals].sort((a, b) => new Date(a.eventDate) - new Date(b.eventDate)).map((rental) => (
                  <div key={rental.id} className="p-6 hover:bg-gray-50 transition-colors">
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                      <div className="flex-1">
                        <div className="flex items-center space-x-2">
                          <h3 className="text-lg font-bold text-gray-900">{rental.clientName}</h3>
                          <span className={`px-2.5 py-0.5 rounded-full text-xs font-medium ${new Date(rental.eventDate) < new Date() ? 'bg-red-100 text-red-800' : 'bg-green-100 text-green-800'}`}>{new Date(rental.eventDate).toLocaleDateString('es-MX', { weekday: 'short', year: 'numeric', month: 'short', day: 'numeric', timeZone: 'UTC' })}</span>
                        </div>
                        {rental.clientPhone && <div className="mt-0.5 text-sm font-medium text-indigo-600 flex items-center"><Phone className="w-3.5 h-3.5 mr-1" /> {rental.clientPhone}</div>}
                        <div className="mt-1 text-sm text-gray-600 flex items-center space-x-4">
                          <span className="flex items-center"><Grid2X2 className="w-4 h-4 mr-1 text-gray-400" /> {rental.widthMeters}m x {rental.lengthMeters}m ({rental.totalModules} mods)</span>
                          <span className="flex items-center"><ImageIcon className="w-4 h-4 mr-1 text-gray-400" /> {rental.material} {rental.material === 'Lona Impresa' && ` (+ $${rental.lonaTotalCost?.toLocaleString()})`}</span>
                        </div>
                        <div className="mt-2 text-sm text-gray-500 flex flex-wrap gap-4">
                          {rental.venueName && <span className="flex items-center bg-gray-100 px-2 py-1 rounded-md"><MapPin className="w-4 h-4 mr-1 text-gray-400" /> {rental.venueName} <span className="ml-1 text-gray-400">| {rental.floorLevel}</span></span>}
                          {rental.monogramColor !== 'Ninguno' && <span className="flex items-center bg-gray-100 px-2 py-1 rounded-md"><Type className="w-4 h-4 mr-1 text-gray-400" /> Monograma: <span className="ml-1 font-medium">{rental.monogramColor}</span></span>}
                          {rental.effects && Object.values(rental.effects).some(v => v) && <span className="flex items-center bg-purple-50 text-purple-700 px-2 py-1 rounded-md border border-purple-100"><Sparkles className="w-4 h-4 mr-1 text-purple-500" /> Efectos: <span className="ml-1 font-bold">+${rental.effectsCost?.toLocaleString()}</span></span>}
                          {rental.isExtendedLocation && <span className="flex items-center bg-red-50 text-red-700 px-2 py-1 rounded-md border border-red-100"><Truck className="w-4 h-4 mr-1 text-red-500" /> Traslado: <span className="ml-1 font-bold">+${rental.extraFee?.toLocaleString()}</span></span>}
                        </div>
                      </div>
                      <div className="flex items-center justify-between sm:justify-end space-x-2 mt-4 sm:mt-0">
                        <div className="text-right mr-2">
                          <p className="text-sm text-gray-500">Total a cobrar</p>
                          <p className="text-lg font-black text-gray-900">${rental.totalPrice.toLocaleString()}</p>
                          {rental.advancePayment > 0 && <p className="text-xs font-bold text-red-600 mt-1">Saldo: ${Math.max(0, rental.totalPrice - rental.advancePayment).toLocaleString()}</p>}
                        </div>
                        <button onClick={() => handleEditRental(rental)} className="p-2 text-blue-600 hover:bg-blue-50 rounded-lg transition-colors border border-transparent hover:border-blue-100"><Edit className="w-5 h-5" /></button>
                        <button onClick={() => handleExportPDF(rental)} className="p-2 text-indigo-600 hover:bg-indigo-50 rounded-lg transition-colors border border-transparent hover:border-indigo-100"><FileText className="w-5 h-5" /></button>
                        <button onClick={() => handleDeleteRental(rental.id)} className="p-2 text-gray-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition-colors"><Trash2 className="w-5 h-5" /></button>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

        </div>
      </main>
    </div>
  );
}