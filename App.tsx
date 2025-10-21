import React, { useState, useEffect } from 'react';
import { Task, Meditation, JournalEntry, JournalData, JourneyItem, ScheduleItem, DailySchedules, ChallengeItem } from './types';
import Header from './components/Header';
import TaskList from './components/TaskList';
import TimeTravel from './components/TimeTravel';
import SavedEntriesList from './components/SavedEntriesList';
import JourneyList from './components/JourneyList';
import ScheduleList from './components/ScheduleList';
import ChallengeList from './components/ChallengeList';
import { initializeApp } from "firebase/app";
import { getDatabase, ref, onValue, set, push, remove, update } from "firebase/database";

// Firebase 설정 (실제 프로젝트 정보로 교체해야 합니다)
const firebaseConfig = {
    apiKey: "AIzaSyDb4pyeCJsd0FrWWEmUOA16oTEUJAsZ808",
    authDomain: "huroom-b0144.firebaseapp.com",
    databaseURL: "https://huroom-b0144-default-rtdb.asia-southeast1.firebasedatabase.app",
    projectId: "huroom-b0144",
    storageBucket: "huroom-b0144.firebasestorage.app",
    messagingSenderId: "555496914747",
    appId: "1:555496914747:web:e304c8e06eb9f3d963811e",
    measurementId: "G-YDPDWBRRBP"
};

// Firebase 앱 및 데이터베이스 초기화
const app = initializeApp(firebaseConfig);
const database = getDatabase(app);

const App: React.FC = () => {

    const getTodayDateString = () => {
        const today = new Date();
        const year = today.getFullYear();
        const month = (today.getMonth() + 1).toString().padStart(2, '0');
        const day = today.getDate().toString().padStart(2, '0');
        return `${year}-${month}-${day}`;
    };

    const [currentDate, setCurrentDate] = useState<string>(getTodayDateString());
    const [journalData, setJournalData] = useState<JournalData>({});
    const [tasks, setTasks] = useState<Task[]>([]);
    const [schedules, setSchedules] = useState<ScheduleItem[]>([]);
    const [challenges, setChallenges] = useState<ChallengeItem[]>([]); 
    const [reviewedDates, setReviewedDates] = useState<Set<string>>(new Set());
    const [lastViewedDate, setLastViewedDate] = useState<string | null>(null);
    const [isLoading, setIsLoading] = useState<boolean>(true);

    // ⭐ 초기 로딩: Firebase에서 모든 데이터를 한 번에 가져와 로컬 상태 초기화
    useEffect(() => {
        console.log("App.tsx: 데이터 로딩 시작"); // ⭐ Console 1
        try {
            const dbRef = ref(database, 'data/user1');
            
            onValue(dbRef, (snapshot) => {
                const data = snapshot.val() || {};
                console.log("App.tsx: Firebase 데이터 수신 완료", data); // ⭐ Console 2
                
                let loadedJournalData: JournalData = data.journalData || {};
                Object.keys(loadedJournalData).forEach(date => {
                    const entry = loadedJournalData[date];
                    if (entry && entry.meditation) {
                        const oldMeditation = entry.meditation as any;
                        // Meditation 타입 안정성 보강
                        entry.meditation = { godsPresence: oldMeditation.godsPresence || '' }; 
                    }
                });
                setJournalData(loadedJournalData);
                
                // Task, Schedule 데이터 로딩 로직은 그대로 유지
                const loadedTasks = data.taskData ? Object.entries(data.taskData).map(([id, task]) => ({ id, ...(task as Omit<Task, 'id'>) })) : [];
                const loadedSchedules = data.scheduleData ? Object.entries(data.scheduleData).map(([id, schedule]) => ({ id, ...(schedule as Omit<ScheduleItem, 'id'>) })) : [];
                
                // ⭐ Challenge data 로딩 시 배열이 아닌 경우 및 불완전한 요소에 대한 최종 안전성 강화
                const loadedChallengeData = data.challengeData || {};
                const loadedChallenges = Object.entries(loadedChallengeData)
                    .map(([id, challenge]) => ({ id, ...(challenge as Omit<ChallengeItem, 'id'>) }))
                    // ⭐ 수정: 유효성 검사를 통해 불완전하거나 비어있는 achievements를 가진 요소를 필터링합니다.
                    .filter((c): c is ChallengeItem => 
                        !!c && 
                        typeof c.id === 'string' && 
                        typeof (c as ChallengeItem).name === 'string' &&
                        Array.isArray((c as ChallengeItem).achievements ?? []) // achievements가 배열이거나 null/undefined일 경우에도 안전하게
                    ) as ChallengeItem[];

                console.log("App.tsx: 로드된 challenges 배열", loadedChallenges); // ⭐ Console 3
                
                setTasks(loadedTasks);
                setSchedules(loadedSchedules);
                setChallenges(loadedChallenges); // 이 시점에서 challenges는 확실히 배열입니다.
                
                setReviewedDates(new Set(data.reviewedDates || []));

                setIsLoading(false);
            }, (error) => {
                console.error("Firebase에서 데이터 불러오기 실패", error);
                setIsLoading(false);
            });
        } catch (error) {
            console.error("Firebase 초기화 또는 데이터 로딩 중 치명적인 오류 발생", error);
            setIsLoading(false);
        }
    }, []);
    
    // reviewedDates 변경 시 Firebase에 저장
    useEffect(() => {
        if (reviewedDates && reviewedDates.size > 0) {
            console.log("App.tsx: reviewedDates 업데이트 트리거", Array.from(reviewedDates)); // ⭐ Console 4
            const dbRef = ref(database, 'data/user1/reviewedDates');
            set(dbRef, Array.from(reviewedDates)).catch((error) => {
                console.error("Firebase에 reviewed dates 저장 실패", error);
            });
        }
    }, [reviewedDates]);
    
    // ... 이하 나머지 로직은 동일합니다. (생략)
    
    // Task, Journey, Schedule, Challenge 관련 핸들러는 로직상 문제가 없으므로 그대로 유지합니다.
    const getEntryForDate = (date: string): JournalEntry => {
        return journalData[date] || {
            meditation: { godsPresence: '' },
            journeyItems: [],
        };
    };

    const updateEntryForDate = (date: string, newEntry: JournalEntry) => {
        setJournalData(prevData => ({
            ...prevData,
            [date]: newEntry,
        }));
    };

    const handleMeditationChange = (updatedMeditation: Meditation) => {
        const entry = getEntryForDate(currentDate);
        updateEntryForDate(currentDate, { ...entry, meditation: updatedMeditation });
    };

    // ⭐ 로컬 상태만 업데이트
    const handleAddTask = () => {
        const newTask: Task = {
            id: Date.now().toString(),
            title: '',
            priority: '중',
            memo: '',
            completed: false,
            dueDate: currentDate,
            dueTime: '',
        };
        setTasks(prevTasks => [...prevTasks, newTask]);
    };

    // ⭐ 로컬 상태만 업데이트
    const handleUpdateTask = (updatedTask: Task) => {
        setTasks(prevTasks => prevTasks.map(task => (task.id === updatedTask.id ? updatedTask : task)));
    };

    // ⭐ 로컬 상태만 업데이트
    const handleDeleteTask = (taskId: string) => {
        setTasks(prevTasks => prevTasks.filter(task => task.id !== taskId));
    };
    
    // ⭐ 로컬 상태만 업데이트
    const handleAddJourneyItem = () => {
        const entry = getEntryForDate(currentDate);
        const newJourneyItem: JourneyItem = {
            id: Date.now().toString(),
            title: '',
            scope: '',
            link: '',
            completed: false,
        };
        updateEntryForDate(currentDate, { ...entry, journeyItems: [...entry.journeyItems, newJourneyItem] });
    };

    // ⭐ 로컬 상태만 업데이트
    const handleUpdateJourneyItem = (updatedJourneyItem: JourneyItem) => {
        const entry = getEntryForDate(currentDate);
        const newJourneyItems = entry.journeyItems.map(item => (item.id === updatedJourneyItem.id ? updatedJourneyItem : item));
        updateEntryForDate(currentDate, { ...entry, journeyItems: newJourneyItems });
    };

    // ⭐ 로컬 상태만 업데이트
    const handleDeleteJourneyItem = (journeyItemId: string) => {
        const entry = getEntryForDate(currentDate);
        const newJourneyItems = entry.journeyItems.filter(item => item.id !== journeyItemId);
        updateEntryForDate(currentDate, { ...entry, journeyItems: newJourneyItems });
    };
    
    // ⭐ 로컬 상태만 업데이트
    const handleAddSchedule = () => {
        const newSchedule: ScheduleItem = {
            id: Date.now().toString(),
            title: '',
            startDate: currentDate,
            startTime: '',
            endDate: currentDate,
            endTime: '',
            location: '',
            memo: '',
            link: '',
            completed: false,
            recurrence: { frequency: 'none' },
        };
        setSchedules(prevSchedules => [...prevSchedules, newSchedule]);
    };

    // ⭐ 로컬 상태만 업데이트
    const handleUpdateSchedule = (updatedSchedule: ScheduleItem) => {
        setSchedules(prevSchedules => 
            prevSchedules.map(schedule => 
                schedule.id === updatedSchedule.id ? updatedSchedule : schedule
            )
        );
    };

    // ⭐ 로컬 상태만 업데이트
    const handleDeleteSchedule = (scheduleId: string) => {
        setSchedules(prevSchedules => prevSchedules.filter(schedule => schedule.id !== scheduleId));
    };

    // ⭐ 로컬 상태만 업데이트
    const handleAddChallenge = () => {
         // challenges가 빈 배열로 초기화되었으므로 안전합니다.
        if ((challenges as ChallengeItem[]).length >= 5) { 
            alert('도전은 최대 5개까지 추가할 수 있습니다.');
            return;
        }
        const newChallenge: ChallengeItem = {
            id: Date.now().toString(),
            name: '',
            startDate: getTodayDateString(),
            endDate: '',
            time: '',
            goal: '',
            achievements: [],
        };
        setChallenges(prev => [...prev, newChallenge]);
        console.log("App.tsx: Challenge 추가됨", newChallenge); // ⭐ Console 5
    };

    // ⭐ 로컬 상태만 업데이트
    const handleUpdateChallenge = (updatedChallenge: ChallengeItem) => {
        setChallenges(prev => prev.map(c => c.id === updatedChallenge.id ? updatedChallenge : c));
        console.log("App.tsx: Challenge 업데이트됨", updatedChallenge); // ⭐ Console 6
    };

    // ⭐ 로컬 상태만 업데이트
    const handleToggleChallengeAchievement = (challengeId: string, date: string) => {
        setChallenges(prevChallenges =>
            prevChallenges.map(challenge => {
                if (challenge.id === challengeId) {
                    // achievements가 null/undefined일 경우를 대비해 빈 배열로 안전하게 초기화
                    const achievements = challenge.achievements ?? []; 
                    const dateIndex = achievements.indexOf(date);
                    const newAchievements =
                        dateIndex > -1
                            ? [...achievements.slice(0, dateIndex), ...achievements.slice(dateIndex + 1)]
                            : [...achievements, date];
                    return { ...challenge, achievements: newAchievements };
                }
                return challenge;
            })
        );
        console.log(`App.tsx: Challenge Achievement 토글됨 (ID: ${challengeId}, Date: ${date})`); // ⭐ Console 7
    };

    const changeDate = (newDate: string) => {
        setLastViewedDate(currentDate);
        setCurrentDate(newDate);
    };

    const handleDateChange = (daysAgo: number) => {
        const today = new Date(getTodayDateString());
        const targetDate = new Date(today);
        targetDate.setDate(today.getDate() - daysAgo);
        changeDate(targetDate.toISOString().split('T')[0]);
    };

    const handleReturnToToday = () => {
        const todayStr = getTodayDateString();
        if (currentDate !== todayStr && lastViewedDate) {
            const today = new Date(getTodayDateString());
            const lastViewed = new Date(currentDate);
            const diffTime = today.getTime() - lastViewed.getTime();
            const diffDays = Math.round(diffTime / (1000 * 60 * 60 * 24));
            if ([1, 3, 7, 14, 30].includes(diffDays)) {
                setReviewedDates(prev => new Set(prev).add(currentDate));
            }
        }
        setCurrentDate(todayStr);
        setLastViewedDate(null);
    };
    
    // ⭐ '저장 / 수정' 버튼 클릭 시 모든 로컬 데이터를 Firebase에 동기화
    const handleSaveData = () => {
        setIsLoading(true); 
        console.log("App.tsx: 데이터 저장 시작"); // ⭐ Console 8

        const journalRef = ref(database, 'data/user1/journalData');
        const tasksRef = ref(database, 'data/user1/taskData');
        const schedulesRef = ref(database, 'data/user1/scheduleData');
        const challengesRef = ref(database, 'data/user1/challengeData');
        
        // challenges 배열이 저장 직전에 유효한지 다시 한 번 확인
        console.log("App.tsx: 저장할 challenges 데이터", challenges); // ⭐ Console 9

        Promise.all([
            set(journalRef, journalData),
            set(tasksRef, tasks),
            set(schedulesRef, schedules),
            set(challengesRef, challenges)
        ])
        .then(() => {
            alert('모든 데이터가 저장되었습니다.');
            console.log("App.tsx: 데이터 저장 성공"); // ⭐ Console 10
            setIsLoading(false); 
        })
        .catch(error => {
            console.error("데이터 저장 실패:", error);
            alert('데이터 저장에 실패했습니다.');
            setIsLoading(false); 
        });
    };

    const currentEntry = getEntryForDate(currentDate);
    const savedDates = Object.keys(journalData)
        .filter(date => {
            const entry = journalData[date];
            if (!entry) return false;
            const hasMeditationContent = Object.values(entry.meditation).some(val => val.trim() !== '');
            // journalData의 journeyItems가 undefined일 가능성에 대비하여 안전하게 접근
            const hasJourneyItems = entry.journeyItems && entry.journeyItems.some(item => item.title.trim() !== '');
            return hasMeditationContent || hasJourneyItems;
        })
        .sort((a, b) => new Date(b).getTime() - new Date(a).getTime());

    const today = getTodayDateString();

    const filteredTasks = tasks
        .filter(task => task.dueDate === currentDate)
        .sort((a, b) => {
            const dateTimeA = new Date(`${a.dueDate}T${a.dueTime || '00:00'}`);
            const dateTimeB = new Date(`${b.dueDate}T${b.dueTime || '00:00'}`);
            if (dateTimeA.getTime() !== dateTimeB.getTime()) {
                return dateTimeA.getTime() - dateTimeB.getTime();
            }
            const priorityOrder: { [key: string]: number } = { '상': 1, '중': 2, '하': 3 };
            return (priorityOrder[a.priority] || 2) - (priorityOrder[b.priority] || 2);
        });

    const generateTwoWeekSchedules = (): DailySchedules[] => {
        const periodSchedules: DailySchedules[] = [];
        
        const [startY, startM, startD] = currentDate.split('-').map(Number);
        const startOfPeriod = new Date(startY, startM - 1, startD);

        for (let i = 0; i < 14; i++) {
            const checkDate = new Date(startOfPeriod);
            checkDate.setDate(startOfPeriod.getDate() + i);
            const checkDateString = checkDate.toISOString().split('T')[0];

            const schedulesForDay = schedules.filter(schedule => {
                const [sy, sm, sd] = schedule.startDate.split('-').map(Number);
                const scheduleStartDate = new Date(sy, sm - 1, sd);
                
                if (checkDate < scheduleStartDate) {
                    return false;
                }
                
                const recurrence = schedule.recurrence;

                if (!recurrence || recurrence.frequency === 'none') {
                    const [ey, em, ed] = schedule.endDate.split('-').map(Number);
                    const scheduleEndDate = new Date(ey, em - 1, ed);
                    return checkDate >= scheduleStartDate && checkDate <= scheduleEndDate;
                }
            
                const dayMap: ('SU' | 'MO' | 'TU' | 'WE' | 'TH' | 'FR' | 'SA')[] = ['SU', 'MO', 'TU', 'WE', 'TH', 'FR', 'SA'];

                switch (recurrence.frequency) {
                    case 'daily':
                        return true;
                    case 'weekly': {
                        const checkDay = dayMap[checkDate.getDay()];
                        if (recurrence.daysOfWeek && recurrence.daysOfWeek.length > 0) {
                            return recurrence.daysOfWeek.includes(checkDay);
                        }
                        const startDay = dayMap[scheduleStartDate.getDay()];
                        return checkDay === startDay;
                    }
                    case 'monthly':
                        return checkDate.getDate() === scheduleStartDate.getDate();
                    case 'yearly':
                        return checkDate.getDate() === scheduleStartDate.getDate() && checkDate.getMonth() === scheduleStartDate.getMonth();
                    default:
                        return false;
                }
            });

            if (schedulesForDay.length > 0) {
                periodSchedules.push({
                    date: checkDateString,
                    schedules: schedulesForDay.sort((a, b) => (a.startTime || '00:00').localeCompare(b.startTime || '00:00')),
                });
            }
        }
        return periodSchedules;
    };
    
    const twoWeekSchedules = generateTwoWeekSchedules();

    if (isLoading) {
        return (
            <div className="min-h-screen container mx-auto p-4 sm:p-6 lg:p-8 font-sans flex items-center justify-center">
                <div className="text-xl font-bold">데이터를 불러오는 중입니다...</div>
            </div>
        );
    }

    return (
        <div className="min-h-screen container mx-auto p-4 sm:p-6 lg:p-8 font-sans">
            <div className="max-w-5xl mx-auto">
                <Header 
                    date={currentDate}
                    meditation={currentEntry.meditation}
                    onMeditationChange={handleMeditationChange}
                />
                <TaskList
                    tasks={filteredTasks}
                    onAddTask={handleAddTask}
                    onUpdateTask={handleUpdateTask}
                    onDeleteTask={handleDeleteTask}
                />
                <JourneyList
                    journeyItems={currentEntry.journeyItems}
                    onAddJourneyItem={handleAddJourneyItem}
                    onUpdateJourneyItem={handleUpdateJourneyItem}
                    onDeleteJourneyItem={handleDeleteJourneyItem}
                />
                <ScheduleList
                    schedules={twoWeekSchedules}
                    onAddSchedule={handleAddSchedule}
                    onUpdateSchedule={handleUpdateSchedule}
                    onDeleteSchedule={handleDeleteSchedule}
                />
                <ChallengeList
                    challenges={challenges}
                    currentDate={currentDate}
                    onAddChallenge={handleAddChallenge}
                    onUpdateChallenge={handleUpdateChallenge}
                    onToggleChallengeAchievement={handleToggleChallengeAchievement}
                />
                <TimeTravel 
                    onDateChange={handleDateChange}
                    onReturnToToday={handleReturnToToday}
                    today={getTodayDateString()}
                    currentDate={currentDate}
                    reviewedDates={reviewedDates}
                />

                <div className="mt-8 text-center">
                    <button
                        onClick={handleSaveData}
                        className="bg-indigo-600 text-white font-bold py-3 px-8 rounded-lg hover:bg-indigo-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-indigo-500 transition-all duration-200 transform hover:scale-105 shadow-lg"
                        disabled={isLoading}
                    >
                        {isLoading ? '저장 중...' : '저장 / 수정'}
                    </button>
                </div>
                
                <SavedEntriesList
                    savedDates={savedDates}
                    currentDate={currentDate}
                    onSelectDate={changeDate}
                />
            </div>
        </div>
    );
};

export default App;