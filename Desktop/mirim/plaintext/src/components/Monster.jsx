import React from 'react';

const Monster = ({ data }) => {
  if (!data) return null;
  const hpPercentage = (data.hp / data.maxHp) * 100;

  return (
    <div style={{
      position: 'absolute', 
      left: data.x - (data.isBoss ? 75 : 55),
      top: data.y - (data.isBoss ? 75 : 55),
      width: (data.isBoss ? '150px' : '110px'), // 적 크기도 키워서 잘 보이게 함
      height: (data.isBoss ? '150px' : '110px'),
      zIndex: 10,
      display: 'flex', 
      flexDirection: 'column', 
      alignItems: 'center'
    }}>
      {/* 💚 체력바: 적이 얼마나 남았는지 확실히 보여줌 */}
      <div style={{ 
        width: '90%', 
        height: '10px', 
        backgroundColor: '#333', 
        borderRadius: '5px', 
        marginBottom: '5px', 
        border: '1px solid #000',
        overflow: 'hidden' 
      }}>
        <div style={{ 
          width: `${hpPercentage}%`, 
          height: '100%', 
          backgroundColor: hpPercentage > 50 ? '#00ff00' : '#ff0000', 
          transition: 'width 0.2s ease-out' 
        }} />
      </div>

      <img 
        src={`/images/${data.type}_3d.png`} 
        style={{ width: '100%', height: '100%', objectFit: 'contain' }} 
        alt="enemy"
        onError={(e) => { e.target.src = `/images/${data.type}.png`; }}
      />
    </div>
  );
};

export default Monster;