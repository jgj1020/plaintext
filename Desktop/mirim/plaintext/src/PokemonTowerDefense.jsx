import React, { useState, useEffect, useRef, useCallback } from 'react';
import Monster from './components/Monster';
import Tower from './components/Tower';

const MAP_SIZE = 700;
const PATH = [{ x: 50, y: 100 }, { x: 550, y: 100 }, { x: 550, y: 350 }, { x: 150, y: 350 }, { x: 150, y: 600 }, { x: 650, y: 600 }];

const TOWER_DATA = {
  froakie: { id: 'froakie', name: '개구마르', cost: 500, range: 160, damage: 40, spd: 800, next: 'frogadier' },
  frogadier: { id: 'frogadier', name: '개굴반장', cost: 1000, range: 200, damage: 120, spd: 600, next: 'greninja' },
  greninja: { id: 'greninja', name: '개굴닌자', cost: 2000, range: 280, damage: 350, spd: 300, next: null }
};

const PokemonTowerDefense = () => {
  const [monsters, setMonsters] = useState([]);
  const [towers, setTowers] = useState([]);
  const [projectiles, setProjectiles] = useState([]);
  const [gold, setGold] = useState(1500); 
  const [selectedTower, setSelectedTower] = useState(null); 
  const [selectedSlot, setSelectedSlot] = useState(null); 
  const [wave, setWave] = useState(0);
  const [waveCleared, setWaveCleared] = useState(true);
  const [baseHp, setBaseHp] = useState(10); 
  const [evoSeq, setEvoSeq] = useState({ active: false, before: '', after: '', beforeImg: '', afterImg: '' });
  const [errorMsg, setErrorMsg] = useState(""); // 🚨 빨간 에러 메시지 상태

  const gameMapRef = useRef();
  const requestRef = useRef();
  const lastAttack = useRef({});

  // 에러 메시지 띄우기 함수
  const triggerError = (msg) => {
    setErrorMsg(msg);
    setTimeout(() => setErrorMsg(""), 2000);
  };

  const spawnMonster = useCallback((isBoss = false) => {
    setMonsters(prev => [...prev, {
        id: Math.random(), 
        x: PATH[0].x, 
        y: PATH[0].y, 
        hp: (isBoss ? 2500 : 100 + (wave * 30)), // 적 체력 하향 조정 (더 잘 죽게)
        maxHp: (isBoss ? 2500 : 100 + (wave * 30)),
        pathIndex: 0, 
        speed: (isBoss ? 0.8 : 1.5),
        type: isBoss ? 'miaow' : ['miaow', 'inkay', 'wobbuffet'][Math.floor(Math.random()*3)],
        isBoss: isBoss
    }]);
  }, [wave]);

  const startNextWave = () => {
    if (!waveCleared) return;
    setWaveCleared(false);
    setWave(prev => prev + 1);
    let count = 10;
    const spawnTimer = setInterval(() => {
        if (count <= 0) {
            clearInterval(spawnTimer);
            if ((wave + 1) % 5 === 0) spawnMonster(true);
            return;
        }
        spawnMonster();
        count--;
    }, 1200);
  };

  const update = useCallback(() => {
    if (evoSeq.active) return;

    setMonsters(prevMonsters => {
      const moved = prevMonsters.map(m => {
        const target = PATH[m.pathIndex + 1];
        if (!target) {
            setBaseHp(hp => Math.max(0, hp - (m.isBoss ? 3 : 1)));
            return null;
        }
        const dx = target.x - m.x, dy = target.y - m.y, dist = Math.sqrt(dx*dx + dy*dy);
        if (dist < 5) return { ...m, pathIndex: m.pathIndex + 1 };
        return { ...m, x: m.x + (dx/dist)*m.speed, y: m.y + (dy/dist)*m.speed };
      }).filter(Boolean);

      if (moved.length === 0 && !waveCleared) setWaveCleared(true);

      const now = Date.now();
      towers.forEach(t => {
        const unit = TOWER_DATA[t.type];
        if (!lastAttack.current[t.id] || now - lastAttack.current[t.id] > unit.spd) {
            const enemy = moved.find(m => Math.sqrt((t.x-m.x)**2 + (t.y-m.y)**2) < unit.range);
            if (enemy) {
                setProjectiles(p => [...p, { id: Math.random(), startX: t.x, startY: t.y, targetId: enemy.id, type: t.type, progress: 0 }]);
                enemy.hp -= unit.damage;
                lastAttack.current[t.id] = now;
            }
        }
      });
      return moved.filter(m => m.hp > 0);
    });

    setProjectiles(prev => prev.map(p => ({ ...p, progress: p.progress + 0.15 })).filter(p => p.progress < 1));
    requestRef.current = requestAnimationFrame(update);
  }, [towers, evoSeq.active, waveCleared]);

  useEffect(() => {
    requestRef.current = requestAnimationFrame(update);
    return () => cancelAnimationFrame(requestRef.current);
  }, [update]);

  const handleEvolution = () => {
    const tower = towers.find(t => t.id === selectedTower.id);
    const unit = TOWER_DATA[tower.type];
    const nextUnit = TOWER_DATA[unit.next];
    
    // 💰 돈 체크 로직 (부족하면 진화 불가!)
    if (gold < nextUnit.cost) {
      triggerError("골드가 부족합니다! 진화할 수 없습니다.");
      return;
    }

    setGold(g => g - nextUnit.cost);
    setEvoSeq({ 
      active: true, 
      before: unit.name, 
      after: nextUnit.name,
      beforeImg: `/images/${unit.id}.png`,
      afterImg: `/images/${nextUnit.id}.png`
    });

    setTimeout(() => {
        setTowers(prev => prev.map(t => t.id === tower.id ? { ...t, type: unit.next } : t));
    }, 2500);

    setTimeout(() => {
        setEvoSeq({ active: false, before: '', after: '', beforeImg: '', afterImg: '' });
        setSelectedTower(null);
    }, 4500);
  };

  const handlePlaceTower = (e) => {
    if (!selectedSlot) return;
    if (gold < TOWER_DATA[selectedSlot].cost) {
        triggerError("골드가 부족합니다!");
        return;
    }
    const rect = gameMapRef.current.getBoundingClientRect();
    setTowers([...towers, { id: Date.now(), type: selectedSlot, x: e.clientX - rect.left, y: e.clientY - rect.top }]);
    setGold(gold - TOWER_DATA[selectedSlot].cost);
    setSelectedSlot(null);
  };

  return (
    <div style={{ backgroundColor: '#0a0a0a', minHeight: '100vh', color: 'white', display: 'flex', flexDirection: 'column', alignItems: 'center', padding: '20px' }}>
      
      {/* 상단 알림 및 UI */}
      {errorMsg && (
        <div style={{ position: 'fixed', top: '100px', backgroundColor: '#ff4444', color: 'white', padding: '15px 30px', borderRadius: '10px', fontWeight: 'bold', zIndex: 2000, boxShadow: '0 0 20px rgba(255,0,0,0.5)', animation: 'pulse 0.5s infinite' }}>
          {errorMsg}
        </div>
      )}

      <div style={{ width: MAP_SIZE, display: 'flex', justifyContent: 'space-between', padding: '15px', background: 'rgba(255,255,255,0.05)', borderRadius: '15px', marginBottom: '15px', border: '1px solid #333' }}>
        <div style={{ color: '#ff5252', fontSize: '18px', fontWeight: 'bold' }}>❤️ BASE: {baseHp}/10</div>
        <div style={{ color: '#ffd700', fontSize: '18px', fontWeight: 'bold' }}>💰 GOLD: ${gold.toLocaleString()}</div>
        <div style={{ color: '#4fc3f7', fontSize: '18px', fontWeight: 'bold' }}>🌊 WAVE {wave}</div>
      </div>

      <div style={{ display: 'flex', gap: '25px' }}>
        <div 
          ref={gameMapRef}
          onClick={handlePlaceTower}
          style={{ width: MAP_SIZE, height: MAP_SIZE, backgroundColor: '#143316', position: 'relative', borderRadius: '15px', border: '5px solid #222', cursor: selectedSlot ? 'crosshair' : 'default' }}
        >
          <svg style={{ position: 'absolute', width: '100%', height: '100%' }}>
              <polyline points={PATH.map(p => `${p.x},${p.y}`).join(' ')} fill="none" stroke="#4a3728" strokeWidth="70" strokeLinecap="round" />
          </svg>

          <div style={{ position: 'absolute', left: PATH[0].x-45, top: PATH[0].y-45, width: '90px', height: '90px', background: '#333', border: '3px solid #f44336', borderRadius: '15px', display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: 'bold' }}>🚀 ROCKET</div>
          <div style={{ position: 'absolute', left: PATH[PATH.length-1].x-45, top: PATH[PATH.length-1].y-45, width: '90px', height: '90px', background: '#0d47a1', border: '3px solid #fff', borderRadius: '15px', display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: 'bold' }}>🏠 지우성</div>

          {towers.map(t => <Tower key={t.id} config={t} onClickTower={() => setSelectedTower(t)} />)}
          {monsters.map(m => <Monster key={m.id} data={m} wave={wave} />)}
          
          {projectiles.map(p => {
              const target = monsters.find(m => m.id === p.targetId);
              if (!target) return null;
              const curX = p.startX + (target.x - p.startX)*p.progress;
              const curY = p.startY + (target.y - p.startY)*p.progress;
              return (
                <div key={p.id} style={{ position: 'absolute', left: curX - 12, top: curY - 12, width: '25px', height: '25px', background: 'cyan', clipPath: 'polygon(50% 0%, 61% 35%, 98% 35%, 68% 57%, 79% 91%, 50% 70%, 21% 91%, 32% 57%, 2% 35%, 39% 35%)', animation: 'spin 0.15s linear infinite', boxShadow: '0 0 10px cyan' }} />
              );
          })}
        </div>

        {/* 유닛 정보창 - 캐릭터 크기 확대 */}
        {selectedTower && (
            <div style={{ width: '280px', padding: '25px', backgroundColor: '#1a1a1a', borderRadius: '20px', border: '3px solid #444', display: 'flex', flexDirection: 'column', gap: '20px' }}>
                <div style={{ textAlign: 'center', background: '#222', borderRadius: '15px', padding: '20px' }}>
                    <img src={`/images/${towers.find(t=>t.id===selectedTower.id).type}.png`} style={{ width: '150px', height: '150px', objectFit: 'contain' }} alt="unit" />
                    <h2 style={{ color: '#81c784' }}>{TOWER_DATA[towers.find(t=>t.id===selectedTower.id).type].name}</h2>
                </div>
                <div style={{ fontSize: '16px', fontWeight: 'bold', borderLeft: '4px solid #4fc3f7', paddingLeft: '10px' }}>
                    ⚔️ DMG: <span style={{ color: '#ff5252' }}>{TOWER_DATA[towers.find(t=>t.id===selectedTower.id).type].damage}</span><br/>
                    ⚡ SPD: <span style={{ color: '#4fc3f7' }}>{(TOWER_DATA[towers.find(t=>t.id===selectedTower.id).type].spd / 1000).toFixed(1)}s</span>
                </div>
                {TOWER_DATA[towers.find(t=>t.id===selectedTower.id).type].next && (
                    <button onClick={handleEvolution} style={{ width: '100%', padding: '15px', backgroundColor: '#2e7d32', color: 'white', borderRadius: '12px', border: 'none', fontWeight: 'bold', cursor: 'pointer', fontSize: '16px' }}>
                        진화: {TOWER_DATA[TOWER_DATA[towers.find(t=>t.id===selectedTower.id).type].next].name}<br/>
                        💰 ${TOWER_DATA[TOWER_DATA[towers.find(t=>t.id===selectedTower.id).type].next].cost}
                    </button>
                )}
            </div>
        )}
      </div>

      {/* 하단 배치 바 */}
      <div style={{ marginTop: '30px', display: 'flex', gap: '20px', padding: '20px', backgroundColor: '#1a1a1a', borderRadius: '20px', border: '2px solid #333' }}>
        <div onClick={() => setSelectedSlot('froakie')} style={{ textAlign: 'center', cursor: 'pointer', padding: '15px', background: selectedSlot === 'froakie' ? '#2e7d32' : '#333', borderRadius: '15px', border: `3px solid ${selectedSlot === 'froakie' ? '#81c784' : '#555'}` }}>
            <img src="/images/froakie.png" style={{ width: '80px', height: '80px', objectFit: 'contain' }} alt="froakie" />
            <div style={{ fontWeight: 'bold', marginTop: '5px' }}>개구마르 ($500)</div>
        </div>
        <button onClick={startNextWave} style={{ padding: '0 40px', backgroundColor: waveCleared ? '#b71c1c' : '#444', color: 'white', borderRadius: '15px', fontWeight: 'bold', fontSize: '20px', border: 'none', cursor: waveCleared ? 'pointer' : 'default' }}>
            {waveCleared ? "START NEXT WAVE" : "DEFENDING..."}
        </button>
      </div>

      {/* 🌟 진화 연출 레이어 (전후 모습 비교) */}
      {evoSeq.active && (
          <div style={{ position: 'fixed', top: 0, left: 0, width: '100vw', height: '100vh', backgroundColor: 'rgba(0,0,0,0.95)', zIndex: 1000, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center' }}>
              <h1 style={{ color: 'white', fontSize: '40px', marginBottom: '40px' }}>오잉? {evoSeq.before}의 모습이...!</h1>
              <div style={{ display: 'flex', alignItems: 'center', gap: '50px' }}>
                  <img src={evoSeq.beforeImg} style={{ width: '200px', height: '200px', opacity: '0.5' }} />
                  <div style={{ fontSize: '80px', animation: 'spin 1s infinite' }}>🌀</div>
                  <img src={evoSeq.afterImg} style={{ width: '250px', height: '250px', animation: 'evolvePulse 2s infinite' }} />
              </div>
              <h2 style={{ color: '#ffd700', fontSize: '35px', marginTop: '40px' }}>축하합니다! {evoSeq.after}(으)로 진화했습니다!</h2>
          </div>
      )}

      <style>{`
        @keyframes spin { from { transform: rotate(0deg); } to { transform: rotate(360deg); } }
        @keyframes pulse { 0% { transform: scale(1); } 50% { transform: scale(1.05); } 100% { transform: scale(1); } }
        @keyframes evolvePulse { 0% { filter: brightness(10); transform: scale(0.8); } 50% { filter: brightness(1); transform: scale(1.1); } 100% { filter: brightness(1); transform: scale(1); } }
      `}</style>
    </div>
  );
};

export default PokemonTowerDefense;