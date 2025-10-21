import React, { useMemo } from 'react';
import { ChallengeItem } from '../types';

interface ChallengeItemComponentProps {
    // ⭐ item: ChallengeItem; -> item이 undefined일 가능성을 고려하여 수정
    item: ChallengeItem | undefined | null;
    currentDate: string;
    onUpdate: (item: ChallengeItem) => void;
    onToggleAchievement: (challengeId: string, date: string) => void;
}

const ChallengeItemComponent: React.FC<ChallengeItemComponentProps> = ({ item, currentDate, onUpdate, onToggleAchievement }) => {
    
    // ⭐ ⭐ 핵심 수정: item이 유효하지 않으면 null을 반환하여 렌더링을 즉시 중단합니다.
    if (!item) {
        console.error("ChallengeItemComponent: item prop이 undefined 또는 null입니다. 렌더링을 중단합니다.");
        return null;
    }

    // item이 ChallengeItem 타입임을 TypeScript에 명시 (null 체크를 했으므로 안전함)
    const currentItem: ChallengeItem = item;

    // Timezone 문제를 해결하고 날짜만 비교할 수 있도록 자정(00:00:00)의 Date 객체를 반환하는 함수
    const getLocalMidnightDate = (dateString: string): Date => {
        if (!dateString) return new Date(0); 
        const date = new Date(`${dateString}T00:00:00`); 
        return date;
    };
    
    const handleInputChange = (field: keyof ChallengeItem, value: string) => {
        onUpdate({ ...currentItem, [field]: value });
    };

    const handleReplaceChallenge = () => {
        if (window.confirm('종목을 교체하시겠습니까? 현재 도전의 달성 기록이 초기화됩니다.')) {
            const today = new Date().toISOString().split('T')[0];
            onUpdate({
                ...currentItem,
                name: '',
                goal: '',
                time: '',
                startDate: today,
                endDate: '',
                achievements: [],
            });
        }
    };
    
    const achievementRate = useMemo(() => {
        // ⭐ Console 1: useMemo가 실행될 때 현재 item의 상태를 확인합니다.
        console.log(`[ChallengeItemComponent] ${currentItem.id} - item 상태:`, currentItem); 
        // ⭐ Console 2: 특히 achievements의 타입을 확인합니다.
        console.log(`[ChallengeItemComponent] ${currentItem.id} - achievements 타입:`, typeof currentItem.achievements, '값:', currentItem.achievements); 

        if (!currentItem.startDate) return 0;

        const today = getLocalMidnightDate(new Date().toISOString().split('T')[0]);
        const startDate = getLocalMidnightDate(currentItem.startDate);
        
        if (startDate > today) return 0;

        const endDate = currentItem.endDate ? getLocalMidnightDate(currentItem.endDate) : today;
        const effectiveEndDate = today < endDate ? today : endDate;

        if (effectiveEndDate < startDate) return 0;
        
        const diffTime = effectiveEndDate.getTime() - startDate.getTime();
        const totalDays = Math.round(diffTime / (1000 * 60 * 60 * 24)) + 1;
        
        // **item.achievements가 배열이 아닐 경우 빈 배열로 처리**
        const achievedCount = (currentItem.achievements ?? []).filter(dateStr => { 
            // 🚨 유효성 검사 추가 (만약 배열 안에 문자열이 아닌 다른 값이 있다면 필터링)
            if (typeof dateStr !== 'string') {
                 console.error(`[ChallengeItemComponent] achievements에 유효하지 않은 날짜 포맷 발견 (string이 아님): ${dateStr}`);
                 return false;
            }
            const achievementDate = getLocalMidnightDate(dateStr);
            return achievementDate >= startDate && achievementDate <= effectiveEndDate;
        }).length; 

        if (totalDays <= 0) return 0;
        
        return Math.round((achievedCount / totalDays) * 100);
    }, [currentItem.startDate, currentItem.endDate, currentItem.achievements]);

    // ⭐ 널 병합 연산자(??)를 사용하여 undefined/null 에러를 방지합니다.
    const isAchievedToday = (currentItem.achievements ?? []).includes(currentDate);

    return (
        <div className="p-4 rounded-lg border border-slate-300 bg-white flex flex-col gap-3">
            <div className="flex items-center gap-3">
                <input
                    type="checkbox"
                    checked={isAchievedToday}
                    onChange={() => onToggleAchievement(currentItem.id, currentDate)}
                    className="h-5 w-5 rounded border-gray-300 text-green-600 focus:ring-green-500 cursor-pointer flex-shrink-0"
                    aria-label={`Mark challenge ${currentItem.name} as complete for ${currentDate}`}
                />
                <input
                    type="text"
                    value={currentItem.name}
                    onChange={(e) => handleInputChange('name', e.target.value)}
                    placeholder="도전 종목"
                    className="flex-grow text-lg font-semibold bg-transparent focus:outline-none focus:bg-slate-50 rounded p-1 -m-1 text-slate-800"
                />
                <button
                    onClick={handleReplaceChallenge}
                    className="text-xs bg-slate-200 text-slate-600 hover:bg-slate-300 font-semibold py-1 px-3 rounded-md transition-colors flex-shrink-0"
                    aria-label="Replace challenge"
                >
                    종목교체
                </button>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-4 gap-y-3 pl-8">
                <div className="flex items-center gap-2">
                    <span className="text-sm font-medium text-slate-500 w-20 shrink-0">도전 시작일:</span>
                    <input type="date" value={currentItem.startDate} onChange={(e) => handleInputChange('startDate', e.target.value)} className="flex-grow text-sm p-1.5 border-b bg-transparent focus:outline-none focus:border-green-500 text-slate-600"/>
                </div>
                <div className="flex items-center gap-2">
                    <span className="text-sm font-medium text-slate-500 w-20 shrink-0">도전 종료일:</span>
                    <input type="date" value={currentItem.endDate} onChange={(e) => handleInputChange('endDate', e.target.value)} className="flex-grow text-sm p-1.5 border-b bg-transparent focus:outline-none focus:border-green-500 text-slate-600"/>
                </div>
                <div className="flex items-center gap-2">
                    <span className="text-sm font-medium text-slate-500 w-20 shrink-0">도전 시간:</span>
                    <input type="time" value={currentItem.time} onChange={(e) => handleInputChange('time', e.target.value)} className="flex-grow text-sm p-1.5 border-b bg-transparent focus:outline-none focus:border-green-500 text-slate-600"/>
                </div>
                <div className="flex items-center gap-2">
                    <span className="text-sm font-medium text-slate-500 w-20 shrink-0">달성률:</span>
                    <div className="flex items-center w-full">
                        <div className="w-full bg-slate-200 rounded-full h-2.5">
                            <div className="bg-green-600 h-2.5 rounded-full" style={{ width: `${achievementRate}%` }}></div>
                        </div>
                        <span className="text-sm font-semibold text-slate-600 ml-2 w-12 text-right">{achievementRate}%</span>
                    </div>
                </div>
                <div className="flex items-center gap-2 sm:col-span-2">
                    <span className="text-sm font-medium text-slate-500 w-20 shrink-0">도전 목표:</span>
                    <input type="text" value={currentItem.goal} onChange={(e) => handleInputChange('goal', e.target.value)} placeholder="도전 목표" className="flex-grow text-sm p-1.5 border-b bg-transparent focus:outline-none focus:border-green-500 text-slate-600"/>
                </div>
            </div>
        </div>
    );
};

export default ChallengeItemComponent;