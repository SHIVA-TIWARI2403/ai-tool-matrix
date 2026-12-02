import React, { useState } from 'react';
import { X, PlusCircle, CheckCircle2, Send, AlertCircle } from 'lucide-react';
import { submitToolToDb } from '../lib/supabase';
import { mapSubmissionToTool } from '../lib/toolMapper';

export default function SubmitToolModal({ isOpen, onClose, categories, onAddTool }) {
  const [formData, setFormData] = useState({
    name: '',
    category: 'text-to-video',
    pricingType: 'Freemium',
    startingPrice: '$10/mo',
    freeTierDetails: 'Free credits on signup',
    websiteUrl: 'https://',
    tagline: '',
    creatorEmail: '',
  });
  const [submitted, setSubmitted] = useState(false);
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  if (!isOpen) return null;

  const handleSubmit = async (e) => {
    e.preventDefault();
    const trimmedName = formData.name.trim();
    const trimmedUrl = formData.websiteUrl.trim();
    if (!trimmedName || !/^https?:\/\/.+/i.test(trimmedUrl)) {
      setErrorMsg('Please enter a tool name and a valid http(s) website URL.');
      return;
    }

    setLoading(true);
    setErrorMsg('');
    try {
      await submitToolToDb(formData);

      const previewTool = mapSubmissionToTool(formData, categories, {
        badge: 'Pending Review',
        source: 'local-preview',
      });
      if (previewTool && onAddTool) {
        onAddTool(previewTool);
      }

      setSubmitted(true);
      setTimeout(() => {
        setSubmitted(false);
        setFormData({
          name: '',
          category: 'text-to-video',
          pricingType: 'Freemium',
          startingPrice: '$10/mo',
          freeTierDetails: 'Free credits on signup',
          websiteUrl: 'https://',
          tagline: '',
          creatorEmail: '',
        });
        onClose();
      }, 2000);
    } catch (err) {
      console.error(err);
      setErrorMsg(err.message || 'Could not submit tool right now. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-slate-900/40 backdrop-blur-md overflow-y-auto">
      <div className="relative w-full max-w-lg bg-white/95 border border-slate-200/90 rounded-3xl shadow-2xl shadow-orange-950/10 overflow-hidden my-auto animate-in zoom-in-95 duration-200">
        {/* Header */}
        <div className="p-6 bg-gradient-to-b from-orange-50/60 to-white border-b border-slate-100 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-xl bg-orange-500/10 text-orange-600 border border-orange-200 flex items-center justify-center">
              <PlusCircle className="w-4 h-4" />
            </div>
            <div>
              <h3 className="text-lg font-bold text-slate-900">Submit an AI Tool</h3>
              <p className="text-xs text-slate-500">
                Save to Supabase Database for admin review & listing
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-400 hover:text-slate-800 hover:bg-slate-100 transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Content */}
        {submitted ? (
          <div className="p-8 text-center space-y-3">
            <div className="w-12 h-12 rounded-full bg-emerald-50 border border-emerald-200 text-emerald-600 flex items-center justify-center mx-auto">
              <CheckCircle2 className="w-6 h-6" />
            </div>
            <h4 className="text-lg font-bold text-slate-900">Tool Saved to Database!</h4>
            <p className="text-xs text-slate-600 max-w-sm mx-auto">
              Your submission is stored in Supabase for moderation and previewed in your session. Once approved by Admin, it becomes public for everyone.
            </p>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="p-6 space-y-4 text-xs">
            {errorMsg && (
              <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs flex items-start gap-2">
                <AlertCircle className="w-4 h-4 text-rose-500 shrink-0 mt-0.5" />
                <span>{errorMsg}</span>
              </div>
            )}

            <div>
              <label className="block text-slate-700 font-semibold mb-1">Tool Name *</label>
              <input
                type="text"
                required
                placeholder="e.g. DreamVoice AI"
                value={formData.name}
                onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-slate-900 placeholder-slate-400 focus:outline-none focus:border-orange-500 focus:ring-2 focus:ring-orange-500/20"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-slate-700 font-semibold mb-1">Category *</label>
                <select
                  value={formData.category}
                  onChange={(e) => setFormData({ ...formData, category: e.target.value })}
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-slate-900 focus:outline-none focus:border-orange-500"
                >
                  {categories
                    .filter((c) => c.id !== 'all')
                    .map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.name}
                      </option>
                    ))}
                </select>
              </div>

              <div>
                <label className="block text-slate-700 font-semibold mb-1">
                  Pricing Model *
                </label>
                <select
                  value={formData.pricingType}
                  onChange={(e) => setFormData({ ...formData, pricingType: e.target.value })}
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-slate-900 focus:outline-none focus:border-orange-500"
                >
                  <option value="Freemium">Freemium</option>
                  <option value="Free">100% Free</option>
                  <option value="Open Source">Open Source</option>
                  <option value="Paid">Paid Only</option>
                </select>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-slate-700 font-semibold mb-1">
                  Starting Price
                </label>
                <input
                  type="text"
                  placeholder="e.g. $10/mo or Free"
                  value={formData.startingPrice}
                  onChange={(e) => setFormData({ ...formData, startingPrice: e.target.value })}
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-slate-900 placeholder-slate-400 focus:outline-none focus:border-orange-500 focus:ring-2 focus:ring-orange-500/20"
                />
              </div>

              <div>
                <label className="block text-slate-700 font-semibold mb-1">
                  Free Tier Allowance
                </label>
                <input
                  type="text"
                  placeholder="e.g. 50 free credits daily"
                  value={formData.freeTierDetails}
                  onChange={(e) =>
                    setFormData({ ...formData, freeTierDetails: e.target.value })
                  }
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-slate-900 placeholder-slate-400 focus:outline-none focus:border-orange-500 focus:ring-2 focus:ring-orange-500/20"
                />
              </div>
            </div>

            <div>
              <label className="block text-slate-700 font-semibold mb-1">
                Official Website URL *
              </label>
              <input
                type="url"
                required
                placeholder="https://yourtool.com"
                value={formData.websiteUrl}
                onChange={(e) => setFormData({ ...formData, websiteUrl: e.target.value })}
                className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-slate-900 placeholder-slate-400 focus:outline-none focus:border-orange-500 focus:ring-2 focus:ring-orange-500/20"
              />
            </div>

            <div>
              <label className="block text-slate-700 font-semibold mb-1">
                Creator / Contact Email
              </label>
              <input
                type="email"
                placeholder="developer@yourtool.com"
                value={formData.creatorEmail}
                onChange={(e) => setFormData({ ...formData, creatorEmail: e.target.value })}
                className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-slate-900 placeholder-slate-400 focus:outline-none focus:border-orange-500 focus:ring-2 focus:ring-orange-500/20"
              />
            </div>

            <div>
              <label className="block text-slate-700 font-semibold mb-1">
                One-line Tagline / Superpower
              </label>
              <textarea
                rows="2"
                placeholder="What makes your AI tool standout?"
                value={formData.tagline}
                onChange={(e) => setFormData({ ...formData, tagline: e.target.value })}
                className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-slate-900 placeholder-slate-400 focus:outline-none focus:border-orange-500 focus:ring-2 focus:ring-orange-500/20"
              />
            </div>

            <div className="pt-2">
              <button
                type="submit"
                disabled={loading}
                className="w-full py-2.5 px-4 rounded-xl font-bold text-white bg-gradient-to-r from-orange-500 to-amber-500 hover:brightness-105 active:scale-95 transition-all flex items-center justify-center gap-2 cursor-pointer shadow-md shadow-orange-500/25"
              >
                <Send className="w-4 h-4" />
                <span>{loading ? 'Saving to Database...' : 'Submit Tool to Directory'}</span>
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
