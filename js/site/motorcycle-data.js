// ════════════════════════════════════════════════════════
// MOTORCYCLE DATA — brand → model cascade for the booking form
// ════════════════════════════════════════════════════════

// ── MOTORCYCLE BRAND → MODEL CASCADE ──────────────────
const motoModels = {
  Honda: ['Wave 110', 'Wave 125', 'TMX125 Alpha', 'XRM 125', 'RS125', 'Beat', 'Click 125i', 'Click160', 'ADV160', 'PCX160', 'Navi', 'CB150R Streetfire', 'CBR150R', 'CRF250L', 'Rebel 500', 'CB500X', 'CBR500R', 'CB650R', 'CBR600RR', 'Africa Twin', 'Gold Wing'],
  Yamaha: ['Vega Force i', 'Mio i125', 'Mio Gear', 'Mio Soul i125', 'Sniper 150', 'Sniper 155', 'Y15ZR', 'NMAX', 'Aerox 155', 'Lexi', 'XSR155', 'YZF-R15', 'MT-15', 'YZF-R3', 'MT-03', 'MT-07', 'YZF-R6', 'Tenere 700'],
  Suzuki: ['Smash 115 Fi', 'Raider R150 Fi', 'Skydrive Sport', 'Address 110 Fi', 'Burgman Street', 'Avenis', 'Gixxer 150', 'Gixxer SF150', 'GSX-R150', 'GSX-S150', 'GSX-R600', 'GSX-R750', 'V-Strom 650', 'Hayabusa'],
  Kawasaki: ['Barako II', 'CT100', 'CT125', 'Rouser NS125', 'Rouser NS160', 'Rouser NS200', 'Rouser RS200', 'Dominar 400', 'KLX150', 'Ninja 400', 'Z400', 'Ninja 650', 'Z650', 'Versys 650', 'Ninja ZX-6R'],
  Bajaj: ['Platina 100', 'Pulsar 150', 'Pulsar NS200', 'Pulsar RS200', 'Avenger 220', 'Dominar 400'],
  Rusi: ['Neptune 125', 'Rush 125', 'Rapid 150', 'Pulse 150', 'Flash 150X', 'RFI 175', 'Macho 175', 'Classic 250i'],
  Motorstar: ['Sapphire 110', 'Zest X110', 'Nicess 110', 'X3M 150', 'Xplorer 250R', 'Cafe 400'],
  Skygo: ['Duke', 'Hero', 'Prince 125', 'Wizard 125', 'Earl 150', 'King', 'Wizard 175', 'Boss', 'Bolt 150'],
  Kymco: ['Like 125 Italia', 'Agility Eco 125', 'Like 150i', 'Super 8 150', 'Skytown 150', 'Racing King 180', 'XTOWN 300i', 'Xciting S 400i', 'AK550'],
  SYM: ['Cutie', 'Fiddle III', 'Joyride 150', 'Cruisym 150'],
  TVS: ['XL 100', 'Raider 125', 'Rockz', 'Dazz', 'Ntorq 125'],
  Haojue: ['UY125', 'TR150', 'NS150', 'DR160'],
  Keeway: ['RKS 125', 'K-Light 200', 'RKV 250'],
  Benelli: ['TNT 150i', 'TNT 250', 'Leoncino 500', '502C'],
  Zontes: ['150X', '350R', '703RR'],
  'QJ Motor': ['SRK 250', 'SRV 250', 'SRK 600'],
  CFMoto: ['150NK', '300NK', '300SS', '650NK', '650MT', '700CL-X'],
  Aprilia: ['SR160', 'RS 660', 'Tuono 660', 'RSV4'],
  Ducati: ['Scrambler Icon', 'Monster', 'Panigale V2', 'Panigale V4', 'Multistrada V4', 'Diavel'],
  BMW: ['G310R', 'G310GS', 'F900R', 'F850GS', 'R1250GS', 'S1000RR', 'R nineT'],
  KTM: ['Duke 200', 'Duke 250', 'Duke 390', 'RC 390', 'Adventure 390', 'Adventure 790'],
  Triumph: ['Trident 660', 'Street Triple', 'Speed Triple', 'Bonneville T120', 'Tiger 900'],
  'Harley-Davidson': ['Iron 883', 'Forty-Eight', 'Street Bob', 'Fat Boy', 'Road King', 'Pan America'],
  'Royal Enfield': ['Classic 350', 'Meteor 350', 'Himalayan', 'Interceptor 650', 'Continental GT 650'],
  Vespa: ['Primavera', 'Sprint', 'GTS 300'],
  'MV Agusta': ['Brutale 800', 'F3 800', 'Turismo Veloce'],
};

function populateMotoModels(brand) {
  const select = document.getElementById('motosModel');
  const otherInput = document.getElementById('motosModelOther');
  const models = motoModels[brand];

  if (brand && models && models.length) {
    select.innerHTML = '<option value="">Select Model</option>' +
      models.map(m => `<option value="${m}">${m}</option>`).join('');
    select.disabled = false;
    select.style.display = '';
    otherInput.style.display = 'none';
    otherInput.value = '';
  } else if (brand === 'Other') {
    select.innerHTML = '<option value="">Select Model</option>';
    select.disabled = true;
    select.style.display = 'none';
    otherInput.style.display = '';
  } else {
    select.innerHTML = '<option value="">Select Brand First</option>';
    select.disabled = true;
    select.style.display = '';
    otherInput.style.display = 'none';
    otherInput.value = '';
  }
}

function getMotoModelValue() {
  const otherInput = document.getElementById('motosModelOther');
  if (otherInput && otherInput.style.display !== 'none') return otherInput.value.trim();
  return document.getElementById('motosModel').value.trim();
}

document.getElementById('motosBrand').addEventListener('change', function () {
  populateMotoModels(this.value);
  clearError('errModel');
});

