import React from 'react';

const Tower = ({ config, onClickTower }) => {
  // 에러 방지 안전장치
  if (!config) return null;

  return (
    <div 
      onClick={(e) => { e.stopPropagation(); onClickTower(); }}
      style={{
        position: 'absolute', 
        left: (config.x || 0) - 75, // 150px의 절반
        top: (config.y || 0) - 100, 
        width: '150px', 
        height: '150px', 
        cursor: 'pointer', 
        zIndex: 20,
        display: 'flex', 
        flexDirection: 'column', 
        alignItems: 'center'
      }}
    >
      <div style={{ 
        backgroundColor: 'rgba(0,0,0,0.8)', color: 'white', padding: '4px 12px', 
        borderRadius: '8px', fontSize: '14px', fontWeight: 'bold', marginBottom: '5px',
        border: '1px solid #ffd700'
      }}>
        {config.type === 'greninja' ? 'MAX' : (config.type === 'frogadier' ? 'Lv.2' : 'Lv.1')}
      </div>

      <img 
        src={`/images/${config.type}.png`} 
        style={{ width: '100%', height: '100%', objectFit: 'contain', filter: 'drop-shadow(0 0 10px rgba(255,255,255,0.5))' }}
        alt="pokemon"
        onError={(e) => { 
          // 이미지 로드 실패 시 글자만 보여줌
          e.target.style.display = 'none';
          if (e.target.nextSibling) e.target.nextSibling.style.display = 'block';
        }}
      />
      <div style={{ display: 'none', color: 'white', fontWeight: 'bold', textShadow: '2px 2px 2px black' }}>
        {config.type}
      </div>
    </div>
  );
};

export default Tower; // 🚨 이게 있어야 에러가 안 납니다!