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

var callRealtimeStats = rpc.declare({\n\tobject: 'luci',\n\tmethod: 'getRealtimeStats',\n\tparams: [ 'mode', 'device' ],\n\texpect: { result: [] }\n});\n\nvar callDHCPLeases = rpc.declare({
	object: 'luci-rpc',
	method: 'getDHCPLeases',
	expect: { '': {} }
});

function formatBytes(bytes) {
	var value = Number(bytes);
	if (!Number.isFinite(value) || value < 0)
		return '—';
	var units = ['B', 'KiB', 'MiB', 'GiB'];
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
	return days ? _('%d days %d hours').format(days, hours) :
		hours ? _('%d hours %d min').format(hours, minutes) :
		_('%d min').format(minutes);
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
					E('h2', _('Aurora Dashboard')),
					E('p', { 'class': 'aurora-live-note' }, _('Live information reported by your router'))
				]),
				E('span', { 'class': 'aurora-live-status' }, [
					E('i', { 'class': 'aurora-live-dot' }),
					_('Connected to LuCI')
				])
			]),
			E('div', { 'class': 'aurora-live-grid', 'id': 'aurora-live-metrics' }, [
				metric(_('Loading'), _('Collecting router information…'), null, 'aurora-live-wide')
			]),
			E('section', { 'class': 'aurora-live-panel' }, [
				E('div', { 'class': 'aurora-live-panel-heading' }, [
					E('h3', _('Connected clients')),
					E('span', { 'id': 'aurora-client-count', 'class': 'aurora-live-count' }, '—')
				]),
				E('div', { 'id': 'aurora-client-list' }, E('p', { 'class': 'aurora-live-note' }, _('Loading client list…')))
			]),
			E('p', { 'class': 'aurora-live-footnote' }, _('Values are read from system and DHCP status. Thermal sensor monitoring is planned for a later update.'))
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
			var wanLabel = wan.length ? (wanUp ? _('Online') : _('Not connected')) : _('Unavailable');

			var metrics = [
				metric(_('Router'), board.hostname || '?', board.model || _('Unknown model'), 'aurora-live-wide'),
				metric(_('Uptime'), info.uptime != null ? uptimeText(info.uptime) : '—', _('Since last reboot')),
				metric(_('System load'), load, _('1 / 5 / 15 minute average')),
				metric(_('Memory used'), used != null ? formatBytes(used) : '—', mem.total != null ? _('of %s').format(formatBytes(mem.total)) : _('Memory data unavailable')),
				metric(_('WAN status'), wanLabel, wan.length ? _('%d upstream interface(s)').format(wan.length) : _('No WAN interface detected')),\n\t\t\t\tmetric(_('WAN traffic'), _('Measuring…'), _('Live RX / TX rate'))
			];


			dom.content(root.querySelector('#aurora-live-metrics'), metrics);

			/* Read the live byte counters from the default-route interface when available. */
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
						value.textContent = '↓ ' + formatBytes(rx) + '/s  ↑ ' + formatBytes(tx) + '/s';
					if (note)
						note.textContent = _('Interface: %s').format(wanIfname);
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
					E('p', { 'class': 'aurora-live-note' }, _('No active DHCP leases found')));
				return;
			}

			var table = E('table', { 'class': 'aurora-live-table' }, [
				E('thead', {}, E('tr', {}, [
					E('th', _('Device')),
					E('th', _('IP address')),
					E('th', _('MAC address'))
				]))
			]);
			var body = E('tbody');
			clients.forEach(function(client) {
				var ip = client.ipaddr || client.ip6addr || (Array.isArray(client.ip6addrs) ? client.ip6addrs[0] : '') || '—';
				body.appendChild(E('tr', {}, [
					E('td', client.hostname || _('Unknown device')),
					E('td', ip),
					E('td', client.macaddr || '—')
				]));
			});
			table.appendChild(body);
			dom.content(root.querySelector('#aurora-client-list'), table);
		}).catch(function(err) {
			root.querySelector('#aurora-live-metrics').textContent = _('Unable to retrieve router status');
			root.querySelector('#aurora-client-list').textContent = _('Status service is currently unavailable');
			console.error('Aurora dashboard refresh failed:', err);
		});
	},

	handleSaveApply: null,
	handleSave: null,
	handleReset: null
});
