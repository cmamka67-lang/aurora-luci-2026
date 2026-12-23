'use strict';
'require view';
'require dom';
'require poll';
'require rpc';
'require network';

var callSystemBoard = rpc.declare({
	object: 'system',
	method: 'board'
});

var callSystemInfo = rpc.declare({
	object: 'system',
	method: 'info'
});

var callRealtimeStats = rpc.declare({
	object: 'luci',
	method: 'getRealtimeStats',
	params: [ 'mode', 'device' ],
	expect: { result: [] }
});

var callDHCPLeases = rpc.declare({
	object: 'luci-rpc',
	method: 'getDHCPLeases',
	expect: { '': {} }
});

function formatBytes(bytes) {
	var value = Number(bytes);
	if (!Number.isFinite(value) || value < 0)
		return '—';
	var units = [ 'Б', 'КиБ', 'МиБ', 'ГиБ' ];
	var index = 0;
	while (value >= 1024 && index < units.length - 1) {
		value /= 1024;
		index++;
	}
	return '%.1f %s'.format(value, units[index]);
}

function metric(label, value, note, extraClass) {
	return E('section', { 'class': 'aurora-live-card ' + (extraClass || '') }, [
		E('div', { 'class': 'aurora-live-label' }, label),
		E('div', { 'class': 'aurora-live-value' }, value == null || value === '' ? '—' : String(value)),
		note ? E('div', { 'class': 'aurora-live-note' }, note) : E([])
	]);
}

function uptimeText(seconds) {
	var s = Math.max(0, Number(seconds) || 0);
	var days = Math.floor(s / 86400);
	var hours = Math.floor((s % 86400) / 3600);
	var minutes = Math.floor((s % 3600) / 60);
	if (days)
		return '%d дн. %d ч.'.format(days, hours);
	if (hours)
		return '%d ч. %d мин.'.format(hours, minutes);
	return '%d мин.'.format(minutes);
}

return view.extend({
	load: function() {
		return Promise.all([
			L.resolveDefault(callSystemBoard(), {}),
			L.resolveDefault(callSystemInfo(), {}),
			L.resolveDefault(callDHCPLeases(), { dhcp_leases: [], dhcp6_leases: [] }),
			L.resolveDefault(network.getWANNetworks(), [])
		]);
	},

	render: function() {
		var root = E('div', { 'class': 'aurora-dashboard' }, [
			E('div', { 'class': 'aurora-dashboard-heading' }, [
				E('div', {}, [
					E('h2', _('Обзор Aurora')),
					E('p', { 'class': 'aurora-live-note' }, _('Текущее состояние маршрутизатора и домашней сети'))
				]),
				E('span', { 'class': 'aurora-live-status' }, [
					E('i', { 'class': 'aurora-live-dot' }),
					_('Связь с LuCI активна')
				])
			]),
			E('div', { 'class': 'aurora-live-grid', 'id': 'aurora-live-metrics' }, [
				metric(_('Загрузка'), _('Получение данных маршрутизатора…'), null, 'aurora-live-wide')
			]),
			E('section', { 'class': 'aurora-live-panel' }, [
				E('div', { 'class': 'aurora-live-panel-heading' }, [
					E('h3', _('Подключённые устройства')),
					E('span', { 'id': 'aurora-client-count', 'class': 'aurora-live-count' }, '—')
				]),
				E('div', { 'id': 'aurora-client-list' }, E('p', { 'class': 'aurora-live-note' }, _('Загрузка списка устройств…')))
			]),
			E('p', { 'class': 'aurora-live-footnote' }, _('Данные получены от системных служб и DHCP. Мониторинг температуры появится в одном из следующих обновлений, если датчик доступен в системе.'))
		]);

		this.refresh(root);
		poll.add(L.bind(this.refresh, this, root), 10);
		return root;
	},

	refresh: function(root) {
		return Promise.all([
			L.resolveDefault(callSystemBoard(), {}),
			L.resolveDefault(callSystemInfo(), {}),
			L.resolveDefault(callDHCPLeases(), { dhcp_leases: [], dhcp6_leases: [] }),
			L.resolveDefault(network.getWANNetworks(), [])
		]).then(function(data) {
			var board = data[0] || {};
			var info = data[1] || {};
			var leases = data[2] || {};
			var wan = Array.isArray(data[3]) ? data[3] : [];
			var mem = info.memory || {};
			var load = Array.isArray(info.load) ? info.load.map(function(v) {
				return (Number(v) / 65535).toFixed(2);
				}).join(' / ') : '—';
			var used = (mem.total != null && mem.free != null) ? Math.max(0, mem.total - mem.free) : null;
			var wanUp = wan.filter(function(iface) {
				return iface.isUp && iface.isUp();
			}).length;
			var wanLabel = wan.length ? (wanUp ? _('Подключено') : _('Нет подключения')) : _('Нет данных');

			var metrics = [
				metric(_('Маршрутизатор'), board.hostname || '—', board.model || _('Модель не определена'), 'aurora-live-wide'),
				metric(_('Время работы'), info.uptime != null ? uptimeText(info.uptime) : '—', _('С последней перезагрузки')),
				metric(_('Нагрузка системы'), load, _('Среднее за 1 / 5 / 15 минут')),
				metric(_('Использование памяти'), used != null ? formatBytes(used) : '—', mem.total != null ? _('из %s').format(formatBytes(mem.total)) : _('Нет данных о памяти')),
				metric(_('Интернет (WAN)'), wanLabel, wan.length ? _('Внешних интерфейсов: %d').format(wan.length) : _('WAN-интерфейс не обнаружен')),
				metric(_('Скорость сети'), _('Измерение…'), _('Входящий и исходящий трафик'))
			];

			dom.content(root.querySelector('#aurora-live-metrics'), metrics);

			/* Получаем скорость по двум последним значениям счётчиков WAN. */
			var wanDevice = wan.length && wan[0].getL3Device ? wan[0].getL3Device() : null;
			var wanIfname = wanDevice && wanDevice.getName ? wanDevice.getName() : null;
			var trafficCard = root.querySelectorAll('.aurora-live-card')[5];
			if (wanIfname && trafficCard) {
				L.resolveDefault(callRealtimeStats('interface', wanIfname), []).then(function(samples) {
					if (!Array.isArray(samples) || samples.length < 2)
						return;
					var previous = samples[samples.length - 2];
					var latest = samples[samples.length - 1];
					var elapsed = Number(latest[0]) - Number(previous[0]);
					if (!(elapsed > 0))
						return;
					var rx = Math.max(0, (Number(latest[1]) - Number(previous[1])) / elapsed);
					var tx = Math.max(0, (Number(latest[2]) - Number(previous[2])) / elapsed);
					var value = trafficCard.querySelector('.aurora-live-value');
					var note = trafficCard.querySelector('.aurora-live-note');
					if (value)
						value.textContent = '↓ ' + formatBytes(rx) + '/с  ↑ ' + formatBytes(tx) + '/с';
					if (note)
						note.textContent = _('Интерфейс: %s').format(wanIfname);
				});
			}

			var active = Array.isArray(leases.dhcp_leases) ? leases.dhcp_leases : [];
			var active6 = Array.isArray(leases.dhcp6_leases) ? leases.dhcp6_leases : [];
			var combined = active.concat(active6);
			var unique = {};
			combined.forEach(function(client) {
				var key = client.macaddr || client.duid || client.ipaddr || client.ip6addr || client.hostname;
				if (key)
					unique[key] = client;
			});
			var clients = Object.keys(unique).map(function(key) { return unique[key]; });
			root.querySelector('#aurora-client-count').textContent = String(clients.length);

			if (!clients.length) {
				dom.content(root.querySelector('#aurora-client-list'),
					E('p', { 'class': 'aurora-live-note' }, _('Активных DHCP-аренд не найдено')));
				return;
			}

			var table = E('table', { 'class': 'aurora-live-table' }, [
				E('thead', {}, E('tr', {}, [
					E('th', _('Устройство')),
					E('th', _('IP-адрес')),
					E('th', _('MAC-адрес'))
				]))
			]);
			var body = E('tbody');
			clients.forEach(function(client) {
				var ip = client.ipaddr || client.ip6addr || (Array.isArray(client.ip6addrs) ? client.ip6addrs[0] : '') || '—';
				body.appendChild(E('tr', {}, [
					E('td', client.hostname || _('Неизвестное устройство')),
					E('td', ip),
					E('td', client.macaddr || '—')
				]));
			});
			table.appendChild(body);
			dom.content(root.querySelector('#aurora-client-list'), table);
		}).catch(function(err) {
			root.querySelector('#aurora-live-metrics').textContent = _('Не удалось получить состояние маршрутизатора');
			root.querySelector('#aurora-client-list').textContent = _('Служба статуса временно недоступна');
			console.error('Aurora dashboard refresh failed:', err);
		});
	},

	handleSaveApply: null,
	handleSave: null,
	handleReset: null
});
