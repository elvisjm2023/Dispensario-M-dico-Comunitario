let currentUser = null;

document.addEventListener('DOMContentLoaded', () => {
    checkSession();
    setupPanels();
});

function setupPanels() {
    // --- PANEL DE PACIENTE (UN SOLO DOCTOR) ---
    document.getElementById('userPanel').innerHTML = `
        <div class="grid grid-cols-1 lg:grid-cols-3 gap-6 mb-8">
            <div class="lg:col-span-2 bg-white rounded-xl shadow-lg p-6 border-l-4 border-teal-500">
                <h2 class="text-2xl font-bold mb-2 text-gray-800">Solicitar Cita Médica</h2>
                <p class="text-gray-500 mb-6 text-sm">El médico de turno atenderá su requerimiento.</p>
                
                <form onsubmit="crearTurno(event)" class="grid grid-cols-1 md:grid-cols-2 gap-4">
                    
                    <div class="md:col-span-2">
                        <label class="block text-sm font-bold text-gray-700 mb-1">Motivo de la Visita</label>
                        <select id="especialidad" required class="w-full px-4 py-2 border rounded-lg bg-gray-50 focus:ring-2 focus:ring-teal-500">
                            <option value="">Seleccione el motivo...</option>
                            <option value="Consulta General">Consulta Médica General (Dolencias)</option>
                            <option value="Control Niño Sano">Control Niño Sano (Peso/Talla)</option>
                            <option value="Control Embarazo">Control de Embarazo</option>
                            <option value="Entrega Medicinas">Solo retirar medicamentos (Crónicos)</option>
                            <option value="Curaciones/Inyectables">Curaciones / Inyectables</option>
                            <option value="Certificado Médico">Solicitud de Certificado Médico</option>
                        </select>
                    </div>

                    <div>
                        <label class="block text-sm font-bold text-gray-700 mb-1">Fecha</label>
                        <input type="date" id="fecha" required min="${new Date().toISOString().split('T')[0]}" class="w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-teal-500">
                    </div>

                    <div>
                        <label class="block text-sm font-bold text-gray-700 mb-1">Hora Disponible</label>
                        <select id="hora" required class="w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-teal-500">
                            <option value="">Seleccione hora...</option>
                            <option value="08:00">08:00 AM</option>
                            <option value="08:30">08:30 AM</option>
                            <option value="09:00">09:00 AM</option>
                            <option value="09:30">09:30 AM</option>
                            <option value="10:00">10:00 AM</option>
                            <option value="10:30">10:30 AM</option>
                            <option value="11:00">11:00 AM</option>
                            <option value="11:30">11:30 AM</option>
                            <option value="14:00">02:00 PM</option>
                            <option value="14:30">02:30 PM</option>
                            <option value="15:00">03:00 PM</option>
                            <option value="15:30">03:30 PM</option>
                        </select>
                    </div>

                    <div class="md:col-span-2">
                        <label class="block text-sm font-bold text-gray-700 mb-1">Describa brevemente su malestar</label>
                        <textarea id="observaciones" rows="2" placeholder="Ej: Tengo fiebre desde ayer, dolor de estómago, renovar receta..." class="w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-teal-500"></textarea>
                    </div>

                    <div class="md:col-span-2">
                        <button type="submit" class="w-full bg-teal-600 text-white py-3 rounded-lg hover:bg-teal-700 transition font-bold shadow-md">Agendar Cita</button>
                    </div>
                </form>
            </div>

            <div class="bg-gradient-to-b from-teal-600 to-teal-800 text-white rounded-xl shadow-lg p-6 flex flex-col justify-between">
                <div>
                    <h3 class="text-xl font-bold mb-4 border-b border-teal-500 pb-2">Información Importante</h3>
                    <ul class="space-y-4 text-sm">
                        <li class="flex items-start">
                            <span class="mr-2 text-xl">👨‍⚕️</span> 
                            <span><strong>Un solo médico:</strong> Los turnos son atendidos por orden de llegada dentro de su horario reservado.</span>
                        </li>
                        <li class="flex items-start">
                            <span class="mr-2 text-xl">👵</span> 
                            <span><strong>Prioridad:</strong> Adultos mayores y mujeres embarazadas tienen preferencia.</span>
                        </li>
                        <li class="flex items-start">
                            <span class="mr-2 text-xl">⚠️</span> 
                            <span>Si no puede asistir, por favor cancele su turno para que otro vecino pueda usarlo.</span>
                        </li>
                    </ul>
                </div>
            </div>
        </div>

        <div class="bg-white rounded-xl shadow-lg p-6">
            <h2 class="text-xl font-bold mb-4 text-gray-800">Mis Citas Programadas</h2>
            <div id="misTurnos"></div>
        </div>
    `;

// PANEL DE ADMINISTRADOR
    document.getElementById('adminPanel').innerHTML = `
        <div class="grid grid-cols-2 md:grid-cols-4 gap-4 mb-8">
            <div class="bg-blue-600 text-white rounded-xl p-4 shadow-lg">
                <p class="text-xs opacity-75">Pacientes en Sistema</p>
                <p id="statPacientes" class="text-3xl font-bold">-</p>
            </div>
            <div class="bg-teal-600 text-white rounded-xl p-4 shadow-lg">
                <p class="text-xs opacity-75">Citas Totales</p>
                <p id="statTurnos" class="text-3xl font-bold">-</p>
            </div>
            <div class="bg-yellow-500 text-white rounded-xl p-4 shadow-lg">
                <p class="text-xs opacity-75">Por Atender</p>
                <p id="statPendientes" class="text-3xl font-bold">-</p>
            </div>
            <div class="bg-purple-600 text-white rounded-xl p-4 shadow-lg">
                <p class="text-xs opacity-75">Citas de Hoy</p>
                <p id="statHoy" class="text-3xl font-bold">-</p>
            </div>
        </div>
        <div class="bg-white rounded-xl shadow-lg p-6 border-t-4 border-blue-600">
            <div class="flex justify-between items-center mb-6">
                <h2 class="text-xl font-bold text-gray-800">Agenda del Médico - El Morro</h2>
                <button onclick="cargarTodosTurnos()" class="text-sm text-blue-600 hover:underline">🔄 Actualizar Lista</button>
            </div>
            <div id="todosTurnos"></div>
        </div>
    `;
}

function showNotification(message, type = 'info') {
    const colors = { success: 'bg-green-500', error: 'bg-red-500', info: 'bg-blue-500' };
    const div = document.createElement('div');
    div.className = `${colors[type]} text-white px-6 py-3 rounded-lg shadow-lg`;
    div.textContent = message;
    document.getElementById('notifications').appendChild(div);
    setTimeout(() => div.remove(), 4000);
}

async function checkSession() {
    const res = await fetch('/api/session');
    const data = await res.json();
    if (data.authenticated) {
        currentUser = data.user;
        showPanel(data.user.rol);
    }
}

function showTab(tab) {
    const loginForm = document.getElementById('loginForm');
    const registerForm = document.getElementById('registerForm');
    const loginTab = document.getElementById('loginTab');
    const registerTab = document.getElementById('registerTab');
    
    if (tab === 'login') {
        loginForm.classList.remove('hidden');
        registerForm.classList.add('hidden');
        loginTab.classList.add('border-blue-600', 'text-blue-600');
        registerTab.classList.remove('border-blue-600', 'text-blue-600');
        registerTab.classList.add('text-gray-500');
    } else {
        registerForm.classList.remove('hidden');
        loginForm.classList.add('hidden');
        registerTab.classList.add('border-blue-600', 'text-blue-600');
        loginTab.classList.remove('border-blue-600', 'text-blue-600');
        loginTab.classList.add('text-gray-500');
    }
}

async function login(e) {
    e.preventDefault();
    const res = await fetch('/api/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
            cedula: document.getElementById('loginCedula').value,
            password: document.getElementById('loginPassword').value
        })
    });
    const data = await res.json();
    if (data.success) {
        currentUser = data.user;
        showNotification('Bienvenido ' + data.user.nombre, 'success');
        showPanel(data.user.rol);
    } else {
        showNotification(data.error, 'error');
    }
}

async function register(e) {
    e.preventDefault();
    const res = await fetch('/api/register', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
            cedula: document.getElementById('regCedula').value,
            nombre: document.getElementById('regNombre').value,
            email: document.getElementById('regEmail').value,
            telefono: document.getElementById('regTelefono').value,
            password: document.getElementById('regPassword').value
        })
    });
    const data = await res.json();
    if (data.success) {
        showNotification('Cuenta creada. Por favor inicie sesión', 'success');
        showTab('login');
        document.getElementById('registerForm').reset();
    } else {
        showNotification(data.error, 'error');
    }
}

async function logout() {
    await fetch('/api/logout', { method: 'POST' });
    location.reload();
}

function showPanel(rol) {
    document.getElementById('authScreen').classList.add('hidden');
    document.getElementById('navbar').classList.remove('hidden');
    document.getElementById('userNameNav').textContent = currentUser.nombre;
    
    if (rol === 'admin') {
        document.getElementById('adminPanel').classList.remove('hidden');
        cargarEstadisticas();
        cargarTodosTurnos();
    } else {
        document.getElementById('userPanel').classList.remove('hidden');
        cargarMisTurnos();
    }
}

async function crearTurno(e) {
    e.preventDefault();
    const res = await fetch('/api/turnos', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
            especialidad: document.getElementById('especialidad').value,
            fecha: document.getElementById('fecha').value,
            hora: document.getElementById('hora').value,
            observaciones: document.getElementById('observaciones').value
        })
    });
    const data = await res.json();
    if (data.success) {
        showNotification('Turno reservado exitosamente', 'success');
        e.target.reset();
        cargarMisTurnos();
    } else {
        showNotification(data.error, 'error');
    }
}

async function cargarMisTurnos() {
    const res = await fetch('/api/turnos/mis-turnos');
    const turnos = await res.json();
    mostrarTurnos(turnos, 'misTurnos', false);
}

async function cargarTodosTurnos() {
    const res = await fetch('/api/turnos');
    const turnos = await res.json();
    mostrarTurnos(turnos, 'todosTurnos', true);
}

function mostrarTurnos(turnos, containerId, isAdmin) {
    const container = document.getElementById(containerId);
    if (!turnos.length) {
        container.innerHTML = '<p class="text-gray-500 text-center py-8">No hay turnos</p>';
        return;
    }
    
    const estadoColors = {
        pendiente: 'bg-yellow-100 text-yellow-800',
        confirmado: 'bg-blue-100 text-blue-800',
        completado: 'bg-green-100 text-green-800',
        cancelado: 'bg-red-100 text-red-800'
    };
    
    container.innerHTML = turnos.map(t => `
        <div class="border rounded-lg p-4 mb-3 hover:shadow-md transition">
            <div class="flex justify-between items-start">
                <div>
                    ${isAdmin ? `<p class="font-semibold">${t.nombre} - ${t.cedula}</p>` : ''}
                    <p class="font-medium">${t.especialidad}</p>
                    <p class="text-gray-600">${t.fecha} - ${t.hora}</p>
                    ${t.observaciones ? `<p class="text-sm text-gray-500">${t.observaciones}</p>` : ''}
                </div>
                <div class="flex space-x-2">
                    <span class="px-3 py-1 rounded-full text-sm ${estadoColors[t.estado]}">${t.estado}</span>
                    ${t.estado === 'pendiente' ? `
                        <button onclick="cambiarEstado(${t.id}, 'cancelado')" class="bg-red-500 text-white px-3 py-1 rounded text-sm">Cancelar</button>
                        ${isAdmin ? `
                            <button onclick="cambiarEstado(${t.id}, 'confirmado')" class="bg-blue-500 text-white px-3 py-1 rounded text-sm">Confirmar</button>
                            <button onclick="cambiarEstado(${t.id}, 'completado')" class="bg-green-500 text-white px-3 py-1 rounded text-sm">Completar</button>
                        ` : ''}
                    ` : ''}
                </div>
            </div>
        </div>
    `).join('');
}

async function cambiarEstado(id, estado) {
    const res = await fetch(`/api/turnos/${id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ estado })
    });
    const data = await res.json();
    if (data.success) {
        showNotification('Turno actualizado', 'success');
        currentUser.rol === 'admin' ? cargarTodosTurnos() : cargarMisTurnos();
        if (currentUser.rol === 'admin') cargarEstadisticas();
    }
}

async function cargarEstadisticas() {
    const res = await fetch('/api/estadisticas');
    const stats = await res.json();
    document.getElementById('statPacientes').textContent = stats.total_pacientes;
    document.getElementById('statTurnos').textContent = stats.total_turnos;
    document.getElementById('statPendientes').textContent = stats.turnos_pendientes;
    document.getElementById('statHoy').textContent = stats.turnos_hoy;
}