import React, {useState, useEffect, useRef} from 'react';
import {Mic, MicOff, FileText, List, Users, CheckSquare, AlertCircle, Globe} from 'lucide-react';
import {motion, AnimatePresence} from 'motion/react';
import {useSpeechRecognition} from '@/hooks/useSpeechRecognition';
import {useGeminiSummarizer} from '@/hooks/useGeminiSummarizer';
import ReactMarkdown from 'react-markdown';
import clsx from 'clsx';
import jsPDF from 'jspdf';

export default function MeetingScribe() {
    const {
        isListening,
        transcript,
        interimTranscript,
        startListening,
        stopListening,
        error: speechError,
        language,
        setLanguage
    } = useSpeechRecognition();

    const {
        minutes,
        isUpdating,
        updateMinutes
    } = useGeminiSummarizer();

    const [lastUpdateLength, setLastUpdateLength] = useState(0);
    const transcriptEndRef = useRef<HTMLDivElement>(null);

    const [newAttendee, setNewAttendee] = useState("");

    const handleAddAttendee = () => {
        const trimmed = newAttendee.trim();
        if (!trimmed) return;
        setAttendees(prev => [...prev, trimmed]);
        setNewAttendee("");
    };

    const handleRemoveAttendee = (index: number) => {
        setAttendees(prev => prev.filter((_, i) => i !== index));
    };

    const [attendees, setAttendees] = useState<string[]>([]);
    const [peopleOptions, setPeopleOptions] = useState<{ id: number, name: string }[]>([]);

    useEffect(() => {
        fetch('/people')
            .then(res => res.json())
            .then(data => setPeopleOptions(data));
    }, []);

    // Auto-scroll transcript
    useEffect(() => {
        transcriptEndRef.current?.scrollIntoView({behavior: 'smooth'});
    }, [transcript, interimTranscript]);

    // Trigger summarization periodically
    useEffect(() => {
        if (!isListening) return;

        const interval = setInterval(() => {
            if (transcript.length > lastUpdateLength + 100) { // Update every ~100 new chars
                updateMinutes(transcript);
                setLastUpdateLength(transcript.length);
            }
        }, 10000); // Check every 10 seconds

        return () => clearInterval(interval);
    }, [isListening, transcript, lastUpdateLength, updateMinutes]);

    // Manual trigger on stop
    useEffect(() => {
        if (!isListening && transcript.length > lastUpdateLength) {
            updateMinutes(transcript);
            setLastUpdateLength(transcript.length);
        }
    }, [isListening, transcript, lastUpdateLength, updateMinutes]);

    const handleGeneratePDF = async () => {
        const doc = new jsPDF();
        let y = 20;

        doc.setFontSize(18);
        doc.setFont('helvetica', 'bold');
        doc.text('Ata de Reunião', 105, y, {align: 'center'});
        y += 10;

        doc.setFontSize(10);
        doc.setFont('helvetica', 'normal');
        doc.text(new Date().toLocaleDateString('pt-BR'), 105, y, {align: 'center'});
        y += 15;

        doc.setFontSize(13);
        doc.setFont('helvetica', 'bold');
        doc.text('Participantes', 15, y);
        y += 7;
        doc.setFontSize(11);
        doc.setFont('helvetica', 'normal');
        attendees.forEach(person => {
            doc.text(`• ${person}`, 20, y);
            y += 6;
        });
        y += 5;

        doc.setFontSize(13);
        doc.setFont('helvetica', 'bold');
        doc.text('Sumário', 15, y);
        y += 7;
        doc.setFontSize(11);
        doc.setFont('helvetica', 'normal');
        const summaryLines = doc.splitTextToSize(minutes.summary || 'Nenhum sumário.', 180);
        doc.text(summaryLines, 15, y);
        y += summaryLines.length * 6 + 5;

        doc.setFontSize(13);
        doc.setFont('helvetica', 'bold');
        doc.text('Ações', 15, y);
        y += 7;
        doc.setFontSize(11);
        doc.setFont('helvetica', 'normal');
        minutes.actionItems.forEach(item => {
            doc.text(`• ${item}`, 20, y);
            y += 6;
        });
        y += 5;

        doc.setFontSize(13);
        doc.setFont('helvetica', 'bold');
        doc.text('Decisões', 15, y);
        y += 7;
        doc.setFontSize(11);
        doc.setFont('helvetica', 'normal');
        minutes.decisions.forEach(item => {
            doc.text(`• ${item}`, 20, y);
            y += 6;
        });

        doc.addPage();
        y = 20;
        doc.setFontSize(13);
        doc.setFont('helvetica', 'bold');
        doc.text('Transcrição Completa', 15, y);
        y += 7;
        doc.setFontSize(10);
        doc.setFont('helvetica', 'normal');
        const transcriptLines = doc.splitTextToSize(transcript || 'Nenhuma transcrição.', 180);
        doc.text(transcriptLines, 15, y);

        doc.save('ata-reuniao.pdf');

        const pdfBlob = doc.output('blob');
        const formData = new FormData();
        formData.append('pdf', pdfBlob, 'ata-reuniao.pdf');

        await fetch('/meetings/save-pdf', {
            method: 'POST',
            body: formData,
        });
    };

    return (
        <div className="min-h-screen bg-slate-50 text-slate-900 font-sans flex flex-col">
            {/* Header */}
            <header
                className="bg-white border-b border-slate-200 px-6 py-4 flex items-center justify-between sticky top-0 z-10 shadow-sm">
                <div className="flex items-center gap-3">
                    <div className="p-2 bg-indigo-600 rounded-lg">
                        <FileText className="w-6 h-6 text-white"/>
                    </div>
                    <div>
                        <h1 className="text-xl font-semibold text-slate-900">AutomaReunião</h1>
                        <p className="text-xs text-slate-500 font-medium">por BRUNO FERREIRA</p>
                    </div>
                </div>

                <div className="flex items-center gap-4">
                    <div
                        className="flex items-center gap-2 bg-slate-100 rounded-full px-3 py-1.5 border border-slate-200">
                        <Globe className="w-4 h-4 text-slate-500"/>
                        <select
                            value={language}
                            onChange={(e) => setLanguage(e.target.value)}
                            className="bg-transparent text-sm font-medium text-slate-700 focus:outline-none cursor-pointer"
                        >
                            <option value="pt-BR">Português (Brasil)</option>
                            <option value="en-US">English (US)</option>
                            <option value="es-ES">Español</option>
                        </select>


                    </div>

                    <button
                        onClick={isListening ? stopListening : startListening}
                        className={clsx(
                            "flex items-center gap-2 px-5 py-2.5 rounded-full font-semibold transition-all shadow-md text-sm",
                            isListening
                                ? "bg-red-500 text-white hover:bg-red-600 shadow-red-200 scale-105"
                                : "bg-indigo-600 text-white hover:bg-indigo-700 hover:scale-105 shadow-indigo-200"
                        )}
                    >
                        {isListening ? (
                            <>
                                <span className="w-2 h-2 rounded-full bg-white animate-ping absolute"/>
                                <MicOff className="w-4 h-4"/>
                                Parar Gravação
                            </>
                        ) : (
                            <>
                                <Mic className="w-4 h-4"/>
                                Iniciar Gravação
                            </>
                        )}
                    </button>

                    <button
                        onClick={handleGeneratePDF}
                        className="flex items-center gap-2 px-4 py-2 rounded-full font-medium bg-emerald-600 text-white hover:bg-emerald-700 border border-transparent transition-all shadow-sm"
                    >
                        <FileText className="w-4 h-4" />
                        Gerar PDF
                    </button>
                </div>
            </header>

            {/* Main Content */}
            <main className="flex-1 flex flex-col md:flex-row overflow-hidden">

                {/* Left Panel: Transcript */}
                <section
                    className="flex-1 flex flex-col border-r border-slate-200 bg-white h-[50vh] md:h-auto overflow-hidden">
                    <div
                        className="px-6 py-4 border-b border-slate-100 bg-slate-50/50 flex items-center justify-between">
                        <h2 className="text-sm font-semibold text-slate-500 uppercase tracking-wider flex items-center gap-2">
                            <FileText className="w-4 h-4"/>
                            Transcrição em Tempo Real
                        </h2>
                        {isListening && (
                            <span className="flex items-center gap-1.5 text-xs font-medium text-red-600 animate-pulse">
                <span className="w-2 h-2 rounded-full bg-red-600"></span>
                Listening...
              </span>
                        )}
                    </div>

                    <div className="flex-1 overflow-y-auto p-6 space-y-4 scroll-smooth">
                        {transcript ? (
                            <div className="prose prose-slate max-w-none">
                                <p className="whitespace-pre-wrap text-slate-700 leading-relaxed">
                                    {transcript}
                                    <span className="text-slate-400 italic">{interimTranscript}</span>
                                </p>
                            </div>
                        ) : (
                            <div className="h-full flex flex-col items-center justify-center text-slate-400">
                                <Mic className="w-12 h-12 mb-4 opacity-20"/>
                                <p>Clique em "Iniciar Gravação" para começar a transcrição.</p>
                            </div>
                        )}
                        <div ref={transcriptEndRef}/>
                    </div>

                    {speechError && (
                        <div
                            className="p-4 bg-red-50 border-t border-red-100 text-red-600 text-sm flex items-center gap-2">
                            <AlertCircle className="w-4 h-4"/>
                            {speechError}
                        </div>
                    )}
                </section>

                {/* Right Panel: Minutes */}
                <section className="flex-1 flex flex-col bg-slate-50 h-[50vh] md:h-auto overflow-hidden">
                    <div className="px-6 py-4 border-b border-slate-200 bg-white flex items-center justify-between">
                        <h2 className="text-sm font-semibold text-slate-500 uppercase tracking-wider flex items-center gap-2">
                            <List className="w-4 h-4"/>
                            Atas da Reunião
                        </h2>
                        {isUpdating && (
                            <span className="text-xs font-medium text-indigo-600 flex items-center gap-1.5">
                <span
                    className="w-3 h-3 border-2 border-indigo-600 border-t-transparent rounded-full animate-spin"></span>
                Updating with Gemini...
              </span>
                        )}
                    </div>

                    <div className="flex-1 overflow-y-auto p-6 space-y-6">
                        {/* Cartão de Sumário */}
                        <motion.div
                            initial={{opacity: 0, y: 10}}
                            animate={{opacity: 1, y: 0}}
                            className="bg-white rounded-xl shadow-sm border border-slate-200 p-5"
                        >
                            <h3 className="text-sm font-semibold text-slate-900 mb-3 flex items-center gap-2">
                                <FileText className="w-4 h-4 text-indigo-500"/>
                                Sumário
                            </h3>
                            <div className="text-slate-600 text-sm leading-relaxed">
                                {minutes.summary ? (
                                    <ReactMarkdown>{minutes.summary}</ReactMarkdown>
                                ) : (
                                    <span className="text-slate-400 italic">Aguardando por Conteúdo...</span>
                                )}
                            </div>
                        </motion.div>

                        {/* Cartão de Ações */}
                        <motion.div
                            initial={{opacity: 0, y: 10}}
                            animate={{opacity: 1, y: 0}}
                            transition={{delay: 0.1}}
                            className="bg-white rounded-xl shadow-sm border border-slate-200 p-5"
                        >
                            <h3 className="text-sm font-semibold text-slate-900 mb-3 flex items-center gap-2">
                                <CheckSquare className="w-4 h-4 text-emerald-500"/>
                                Ações
                            </h3>
                            {minutes.actionItems.length > 0 ? (
                                <ul className="space-y-2">
                                    {minutes.actionItems.map((item, i) => (
                                        <li key={i} className="flex items-start gap-2 text-sm text-slate-700">
                                            <input type="checkbox"
                                                   className="mt-1 rounded border-slate-300 text-indigo-600 focus:ring-indigo-500"/>
                                            <span>{item}</span>
                                        </li>
                                    ))}
                                </ul>
                            ) : (
                                <span className="text-slate-400 text-sm italic">Nenhuma ação foi tomada.</span>
                            )}
                        </motion.div>

                        {/* Cartão de Decisões */}
                        <motion.div
                            initial={{opacity: 0, y: 10}}
                            animate={{opacity: 1, y: 0}}
                            transition={{delay: 0.2}}
                            className="bg-white rounded-xl shadow-sm border border-slate-200 p-5"
                        >
                            <h3 className="text-sm font-semibold text-slate-900 mb-3 flex items-center gap-2">
                                <List className="w-4 h-4 text-amber-500"/>
                                Decisões
                            </h3>
                            {minutes.decisions.length > 0 ? (
                                <ul className="list-disc list-inside space-y-1 text-sm text-slate-700">
                                    {minutes.decisions.map((item, i) => (
                                        <li key={i}>{item}</li>
                                    ))}
                                </ul>
                            ) : (
                                <span className="text-slate-400 text-sm italic">Nenhuma decisão registrada.</span>
                            )}
                        </motion.div>

                        {/* Cartão de Participantes */}
                        <motion.div
                            initial={{opacity: 0, y: 10}}
                            animate={{opacity: 1, y: 0}}
                            transition={{delay: 0.3}}
                            className="bg-white rounded-xl shadow-sm border border-slate-200 p-5"
                        >
                            <h3 className="text-sm font-semibold text-slate-900 mb-3 flex items-center gap-2">
                                <Users className="w-4 h-4 text-blue-500"/>
                                Participantes da Reunião
                            </h3>

                            {/* Campo de entrada */}
                            <div className="flex gap-2 mb-3">
                                <select
                                    value={newAttendee}
                                    onChange={(e) => setNewAttendee(e.target.value)}
                                    className="flex-1 text-sm border border-slate-200 rounded-md px-3 py-1.5 text-slate-700 focus:outline-none focus:ring-2 focus:ring-blue-500"
                                >
                                    <option value="">Selecione um participante...</option>
                                    {peopleOptions.map(person => (
                                        <option key={person.id} value={person.name}>
                                            {person.name}
                                        </option>
                                    ))}
                                </select>
                                <button
                                    onClick={handleAddAttendee}
                                    className="px-3 py-1.5 bg-blue-500 hover:bg-blue-600 text-white text-sm font-medium rounded-md transition-colors"
                                >
                                    Adicionar
                                </button>
                            </div>

                            {/* Lista de badges */}
                            {attendees.length > 0 ? (
                                <div className="flex flex-wrap gap-2">
                                    {attendees.map((person, i) => (
                                        <span
                                            key={i}
                                            className="flex items-center gap-1 px-2 py-1 bg-slate-100 text-slate-600 text-xs rounded-md font-medium border border-slate-200"
                                        >
                {person}
                                            <button
                                                onClick={() => handleRemoveAttendee(i)}
                                                className="text-slate-400 hover:text-red-500 transition-colors ml-1"
                                            >
                    ✕
                </button>
            </span>
                                    ))}
                                </div>
                            ) : (
                                <span className="text-slate-400 text-sm italic">Nenhum participante adicionado.</span>
                            )}
                        </motion.div>
                    </div>
                </section>
            </main>
        </div>
    );
}
