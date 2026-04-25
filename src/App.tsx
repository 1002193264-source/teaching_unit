/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useState, useRef, useEffect } from 'react';
import { streamPhysicsUnit } from './lib/gemini';
import { CodeIcon, PlayIcon, DownloadIcon, CopyIcon, ChevronRightIcon } from 'lucide-react';

export default function App() {
  const [topic, setTopic] = useState('');
  const [grade, setGrade] = useState('');
  const [lessons, setLessons] = useState('');
  const [numQuestions, setNumQuestions] = useState('10');
  const [pointsPerQuestion, setPointsPerQuestion] = useState('10');
  
  const [submitted, setSubmitted] = useState(false);
  const [generating, setGenerating] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [rawText, setRawText] = useState('');
  const [htmlContent, setHtmlContent] = useState('');
  const [activeTab, setActiveTab] = useState<'preview' | 'code'>('preview');
  const iframeRef = useRef<HTMLIFrameElement>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (topic && grade && lessons && numQuestions && pointsPerQuestion) {
      setSubmitted(true);
      setGenerating(true);
      setError(null);
      setRawText('');
      setHtmlContent('');
      
      try {
        let text = '';
        for await (const chunk of streamPhysicsUnit(topic, grade, lessons, numQuestions, pointsPerQuestion)) {
          text += chunk;
          setRawText(text);

          
          // Extract HTML content from markdown block, or just use the text if no block yet
          const htmlMatch = text.match(/```html\s*([\s\S]*?)(?:```|$)/);
          if (htmlMatch) {
            setHtmlContent(htmlMatch[1]);
          } else if (text.trim().startsWith('<')) {
            setHtmlContent(text.replace(/```/g, ''));
          }
        }
      } catch (err: any) {
        console.error('Error generating unit:', err);
        const errorMessage = err?.message || String(err);
        if (errorMessage.includes('429') || errorMessage.includes('quota') || errorMessage.includes('RESOURCE_EXHAUSTED') || err?.status === 429) {
          setError('لقد تجاوزت الحد المسموح به لعدد الطلبات في واجهة برمجة التطبيقات (Quota Exceeded). يرجى التحقق من تفاصيل واجهة برمجة تطبيقات Gemini الخاصة بك وتفاصيل الفوترة.');
        } else if (errorMessage.includes('404') || errorMessage.includes('NOT_FOUND')) {
          setError('حدث خطأ: النموذج المطلوب غير موجود. يرجى التأكد من توفر النموذج في حسابك أو التواصل مع الدعم التقني.');
        } else {
          setError('حدث خطأ غير متوقع أثناء توليد الوحدة. يرجى المحاولة مرة أخرى.');
        }
      } finally {
        setGenerating(false);
      }
    }
  };

  const handleCopy = () => {
    navigator.clipboard.writeText(htmlContent);
    alert('تم نسخ الكود بنجاح!');
  };

  const handleDownload = () => {
    const blob = new Blob([htmlContent], { type: 'text/html' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `وحدة_${topic.replace(/\s+/g, '_')}.html`;
    a.click();
    URL.revokeObjectURL(url);
  };

  if (submitted) {
    return (
      <div className="h-screen w-full bg-slate-100 flex flex-col font-sans overflow-hidden" dir="rtl">
        {/* Header */}
        <header className="bg-slate-900 text-white p-4 flex justify-between items-center shadow-lg shrink-0">
          <div className="flex items-center gap-4">
            <button 
              onClick={() => { setSubmitted(false); setRawText(''); setHtmlContent(''); }}
              className="p-2 bg-slate-800 hover:bg-slate-700 rounded-lg transition-colors flex items-center gap-2"
            >
              <ChevronRightIcon className="w-5 h-5" />
              <span>محتوى جديد</span>
            </button>
            <div>
              <h1 className="font-bold text-xl flex items-center gap-2">
                <span>👨‍🏫</span> جيمس
              </h1>
              <div className="text-xs text-blue-300">
                وحدة {topic} • الصف {grade} • {lessons} حصص
              </div>
            </div>
          </div>
          
          <div className="flex items-center gap-2">
            <div className="flex bg-slate-800 rounded-lg p-1 mr-4">
              <button 
                onClick={() => setActiveTab('preview')}
                className={`px-4 py-2 rounded-md flex items-center gap-2 text-sm font-semibold transition-colors ${activeTab === 'preview' ? 'bg-blue-600 text-white' : 'text-slate-400 hover:text-white'}`}
              >
                <PlayIcon className="w-4 h-4" /> العرض المباشر
              </button>
              <button 
                onClick={() => setActiveTab('code')}
                className={`px-4 py-2 rounded-md flex items-center gap-2 text-sm font-semibold transition-colors ${activeTab === 'code' ? 'bg-blue-600 text-white' : 'text-slate-400 hover:text-white'}`}
              >
                <CodeIcon className="w-4 h-4" /> الكود البرمجي
              </button>
            </div>
            
            <button 
              onClick={handleCopy}
              disabled={generating || !htmlContent}
              className="p-2 bg-slate-800 hover:bg-slate-700 disabled:opacity-50 rounded-lg transition-colors text-white"
              title="نسخ الكود"
            >
              <CopyIcon className="w-5 h-5" />
            </button>
            <button 
              onClick={handleDownload}
              disabled={generating || !htmlContent}
              className="p-2 bg-slate-800 hover:bg-slate-700 disabled:opacity-50 rounded-lg transition-colors text-white"
              title="تحميل كملف HTML"
            >
              <DownloadIcon className="w-5 h-5" />
            </button>
          </div>
        </header>

        {generating && (
          <div className="bg-blue-600 text-white px-4 py-2 text-sm flex items-center justify-center gap-3 shrink-0">
            <div className="animate-spin w-4 h-4 border-2 border-white border-t-transparent rounded-full"></div>
            <span>يقوم جيمس الآن ببناء الوحدة الدراسية التفاعلية... قد يستغرق هذا بضع دقائق بسبب دقة المحتوى المطلوب.</span>
          </div>
        )}

        {error && (
          <div className="bg-red-50 text-red-600 px-4 py-3 text-sm flex items-start gap-3 shrink-0 border-b border-red-200">
            <span className="text-xl">⚠️</span>
            <div>
              <strong className="block font-bold">حدث خطأ</strong>
              <span>{error}</span>
            </div>
          </div>
        )}

        {/* Content Area */}
        <main className="flex-1 w-full bg-white relative overflow-hidden flex">
          {activeTab === 'preview' ? (
            <div className="w-full h-full p-4 bg-slate-200">
               <div className="w-full h-full bg-white rounded-xl shadow-xl overflow-hidden border border-slate-300">
                  <iframe 
                    ref={iframeRef}
                    title="Preview"
                    className="w-full h-full border-none bg-white"
                    srcDoc={htmlContent || '<html><body style="display:flex;align-items:center;justify-content:center;height:100vh;font-family:sans-serif;color:#666;">جاري التوليد...</body></html>'}
                  />
               </div>
            </div>
          ) : (
            <div className="w-full h-full overflow-auto bg-[#1e1e1e] p-6">
              <pre className="text-emerald-400 font-mono text-sm block min-w-max" dir="ltr">
                {htmlContent}
                {generating && <span className="animate-pulse">_</span>}
              </pre>
            </div>
          )}
        </main>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col items-center justify-center p-6 text-slate-800" dir="rtl">
      <div className="max-w-xl w-full bg-white rounded-3xl shadow-xl border border-slate-200 overflow-hidden">
        <header className="bg-slate-900 p-8 text-center relative overflow-hidden">
          <div className="absolute top-4 right-4 text-7xl opacity-10">👨‍🏫</div>
          <h1 className="text-3xl font-bold text-white mb-2 relative z-10">مرحباً زميلي المعلم! 👋</h1>
          <p className="text-blue-200 text-lg relative z-10">أنا جيمس — وأنا متحمس لنبني معاً درساً يجعل طلابك يحبون الفيزياء!</p>
        </header>
        
        <main className="p-8">
          <p className="text-lg mb-6 text-center font-semibold text-slate-700">
            أخبرني بثلاثة أشياء فقط للبدء:
          </p>
          
          <form onSubmit={handleSubmit} className="space-y-6">
            <div className="space-y-2">
              <label htmlFor="topic" className="flex items-center gap-2 text-slate-700 font-bold mb-1">
                 <span className="bg-blue-600 text-white w-6 h-6 rounded-full flex items-center justify-center text-sm">١</span> موضوع الوحدة
              </label>
              <input 
                id="topic"
                type="text" 
                value={topic}
                onChange={(e) => setTopic(e.target.value)}
                placeholder="مثال: الضغط، الكهرباء، قوانين نيوتن..."
                className="w-full p-4 border border-slate-200 rounded-xl bg-slate-50 focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all"
                required
              />
            </div>
            
            <div className="space-y-2">
               <label htmlFor="grade" className="flex items-center gap-2 text-slate-700 font-bold mb-1">
                 <span className="bg-orange-500 text-white w-6 h-6 rounded-full flex items-center justify-center text-sm">٢</span> الصف الدراسي
              </label>
              <select 
                id="grade"
                value={grade}
                onChange={(e) => setGrade(e.target.value)}
                className="w-full p-4 border border-slate-200 rounded-xl bg-slate-50 focus:bg-white focus:outline-none focus:ring-2 focus:ring-orange-500 focus:border-transparent transition-all appearance-none"
                required
              >
                <option value="" disabled>اختر الصف...</option>
                <option value="السابع">الصف السابع</option>
                <option value="الثامن">الصف الثامن</option>
                <option value="التاسع">الصف التاسع</option>
                <option value="العاشر">الصف العاشر</option>
              </select>
            </div>
            
            <div className="space-y-2">
               <label htmlFor="lessons" className="flex items-center gap-2 text-slate-700 font-bold mb-1">
                 <span className="bg-emerald-600 text-white w-6 h-6 rounded-full flex items-center justify-center text-sm">٣</span> عدد الحصص المخصصة
              </label>
               <input 
                id="lessons"
                type="number" 
                min="1"
                max="10"
                value={lessons}
                onChange={(e) => setLessons(e.target.value)}
                placeholder="كم حصة مخصصة لهذه الوحدة؟"
                className="w-full p-4 border border-slate-200 rounded-xl bg-slate-50 focus:bg-white focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:border-transparent transition-all"
                required
              />
            </div>

            <div className="space-y-4 pt-4 border-t border-slate-200">
               <h3 className="font-bold text-slate-800">إعدادات الاختبار النهائي:</h3>
               <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <label htmlFor="numQuestions" className="block text-slate-700 font-semibold mb-1 text-sm">
                      عدد الأسئلة
                    </label>
                    <input 
                      id="numQuestions"
                      type="number" 
                      min="1"
                      value={numQuestions}
                      onChange={(e) => setNumQuestions(e.target.value)}
                      className="w-full p-3 border border-slate-200 rounded-xl bg-slate-50 focus:bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500 transition-all"
                      required
                    />
                  </div>
                  <div className="space-y-2">
                    <label htmlFor="pointsPerQuestion" className="block text-slate-700 font-semibold mb-1 text-sm">
                      علامة كل سؤال
                    </label>
                    <input 
                      id="pointsPerQuestion"
                      type="number" 
                      min="1"
                      value={pointsPerQuestion}
                      onChange={(e) => setPointsPerQuestion(e.target.value)}
                      className="w-full p-3 border border-slate-200 rounded-xl bg-slate-50 focus:bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500 transition-all"
                      required
                    />
                  </div>
               </div>
            </div>
            
            <button 
              type="submit"
              disabled={generating}
              className="w-full bg-slate-900 hover:bg-slate-800 disabled:opacity-70 text-white font-bold text-lg py-4 px-6 rounded-xl transition-all flex items-center justify-center gap-2 mt-8 shadow-md"
            >
              ابنِ التجربة الآن 🚀
            </button>
          </form>
        </main>
      </div>
       <div className="mt-8 text-center p-4 bg-pink-50 border border-pink-200 rounded-xl max-w-xl text-pink-700 font-medium">
            💡 <span className="font-bold">فلسفة جيمس:</span> الفيزياء ليست مادة تُحفظ — هي عالم يُكتشف.
      </div>
    </div>
  );
}
