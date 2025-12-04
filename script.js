// Mapa começa em Porto Alegre
const map = L.map('map').setView([-30.03, -51.23], 11);

L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
    attribution: '© OpenStreetMap'
}).addTo(map);

const marker = L.marker([-30.03, -51.23]).addTo(map);


// Gráfico vazio
const ctx = document.getElementById('graficoClima').getContext('2d');

let chartGraph = new Chart(ctx, {
    type: 'line',
    data: {
        labels: [],
        datasets: [{
            label: 'Chance de Chuva (%)',
            data: [],
            borderColor: 'rgba(29, 78, 216, 1)',
            backgroundColor: 'rgba(29, 78, 216, 0.12)',
            fill: true,
            tension: 0.35
        }]
    },
    options: {
        responsive: true,
        maintainAspectRatio: false,
        scales: {
            y: { beginAtZero: true, max: 100 }
        }
    }
});


// Ícones
function pegarIconeClass(codigo, noite = false) {
    if (codigo === 0) return noite ? 'wi-night-clear' : 'wi-day-sunny';
    if (codigo <= 3) return 'wi-cloud';
    if (codigo <= 48) return 'wi-fog';
    if (codigo <= 67) return 'wi-rain';
    if (codigo <= 86) return 'wi-sleet';
    if (codigo >= 95) return 'wi-thunderstorm';
    return 'wi-cloud';
}

function interpretarCodigo(codigo) {
    if (codigo === 0) return "Céu limpo";
    if (codigo <= 3) return "Parcialmente nublado";
    if (codigo <= 67) return "Chuva";
    if (codigo >= 95) return "Tempestade";
    return "Nublado";
}


// Busca cidade
async function buscarCidadeNome(cidade) {
    const url = `https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(cidade)}&count=1&language=pt&format=json`;
    const req = await fetch(url);
    return await req.json();
}

// Busca clima
async function buscarDadosClimaticos(lat, lon, nomeExibicao) {
    const url = `
    https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lon}
    &current=temperature_2m,relative_humidity_2m,weather_code,wind_speed_10m
    &hourly=precipitation_probability
    &daily=weather_code,temperature_2m_max,temperature_2m_min
    &timezone=auto
  `.replace(/\s+/g, '');

    const req = await fetch(url);
    const dados = await req.json();

    atualizarTela(dados, lat, lon, nomeExibicao);
}


// Atualiza a tela
function atualizarTela(dados, lat, lon, nomeCidade) {

    document.getElementById('cidade-nome').innerText = nomeCidade;

    document.getElementById('temp-atual').innerText = `${Math.round(dados.current.temperature_2m)}°C`;
    document.getElementById('umidade').innerText = dados.current.relative_humidity_2m;
    document.getElementById('vento').innerText = dados.current.wind_speed_10m;
    document.getElementById('condicao-texto').innerText = interpretarCodigo(dados.current.weather_code);

    const classeIcone = pegarIconeClass(dados.current.weather_code);
    document.getElementById('icone-tempo').className = `icon-big wi ${classeIcone}`;

    map.setView([lat, lon], 12);
    marker.setLatLng([lat, lon]);

    const horas = dados.hourly.time.slice(0, 24).map(t => new Date(t).getHours() + 'h');
    const chances = dados.hourly.precipitation_probability.slice(0, 24);

    chartGraph.data.labels = horas;
    chartGraph.data.datasets[0].data = chances;
    chartGraph.update();

    const boxPrevisao = document.getElementById('forecast-container');
    boxPrevisao.innerHTML = '';

    for (let i = 0; i < 5; i++) {
        const dia = new Date(dados.daily.time[i]).toLocaleDateString('pt-BR', {
            weekday: 'short',
            day: 'numeric'
        });

        const max = Math.round(dados.daily.temperature_2m_max[i]);
        const min = Math.round(dados.daily.temperature_2m_min[i]);
        const code = dados.daily.weather_code[i];
        const iconeDia = pegarIconeClass(code);

        boxPrevisao.innerHTML += `
      <div class="forecast-card">
        <h4>${dia}</h4>
        <div class="wi ${iconeDia}"></div>
        <div style="display:flex; gap:12px; justify-content:center; margin-top:8px;">
          <span class="arrow-up">▲ ${max}°C</span>
          <span class="arrow-down">▼ ${min}°C</span>
        </div>
      </div>
    `;
    }
}


// Botão buscar
document.getElementById('searchBtn').addEventListener('click', async () => {
    const city = document.getElementById('cityInput').value.trim();
    if (!city) return alert('Digite o nome de uma cidade');

    const geo = await buscarCidadeNome(city);

    if (!geo.results || geo.results.length === 0)
        return alert('Cidade não encontrada');

    const dados = geo.results[0];
    buscarDadosClimaticos(dados.latitude, dados.longitude, `${dados.name} - ${dados.admin1 || ''}`);
});

// Botão localização
document.getElementById('geoBtn').addEventListener('click', () => {
    if (!navigator.geolocation) return alert('Seu navegador não suporta localização');

    navigator.geolocation.getCurrentPosition(
        pos => buscarDadosClimaticos(pos.coords.latitude, pos.coords.longitude, 'Sua Localização'),
        () => alert('Não foi possível pegar sua localização')
    );
});

// Tema
const themeToggle = document.getElementById('themeToggle');
const themeIcon = document.getElementById('themeIcon');

themeToggle.addEventListener('click', () => {
    document.body.classList.toggle('dark');
    themeIcon.className = document.body.classList.contains('dark')
        ? 'wi wi-night-clear'
        : 'wi wi-day-sunny';
});

// Carrega Porto Alegre no início
buscarDadosClimaticos(-30.03, -51.23, 'Porto Alegre - RS');
