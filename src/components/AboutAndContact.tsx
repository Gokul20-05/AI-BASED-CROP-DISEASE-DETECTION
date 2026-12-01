import { useState, type FormEvent } from 'react';
import { CheckCircle2, Loader2, Mail, Send } from 'lucide-react';
import { submitContactForm, ApiError } from '../api/client';
import { PLATFORM_IMAGERY } from '../data/cropProfiles';

export function AboutAndContact() {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [message, setMessage] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [ticketId, setTicketId] = useState<string | null>(null);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    setTicketId(null);

    if (name.trim().length < 2) {
      setError('Please enter your name (at least 2 characters).');
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      setError('Please enter a valid email address.');
      return;
    }
    if (message.trim().length < 10) {
      setError('Please write a message of at least 10 characters.');
      return;
    }

    setSubmitting(true);
    try {
      const res = await submitContactForm({
        name: name.trim(),
        email: email.trim(),
        message: message.trim(),
      });
      setTicketId(res.ticketId);
      setName('');
      setEmail('');
      setMessage('');
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Unable to send message right now.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <section className="py-10 sm:py-14 bg-[#FAFBF7] min-h-[calc(100vh-4rem)]">
      <div className="max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-8 space-y-16">
        {/* About Us Section */}
        <div className="bg-white border border-[#E2E8DF] rounded-2xl p-6 sm:p-10 space-y-10">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
            <div className="lg:col-span-7 space-y-4">
              <p className="text-sm font-medium text-[#166534]">About the Project</p>
              <h1 className="font-display text-3xl sm:text-4xl font-bold tracking-tight text-[#14261C] [text-wrap:balance]">
                Protecting agricultural livelihoods with early AI pathology intelligence
              </h1>
              <p className="text-base text-[#4B5E52] leading-relaxed">
                Plant diseases account for significant global staple and horticultural crop losses every season. Smallholder and commercial growers often rely on delayed manual inspection, by which time fungal spores or bacterial lesions have already spread across surrounding rows.
              </p>
              <p className="text-base text-[#4B5E52] leading-relaxed">
                Developed as an Artificial Intelligence and Data Science agricultural platform, <strong className="text-[#14261C]">AgriGuard AI</strong> pairs deep visual leaf classification (inspired by Convolutional Neural Networks and PlantVillage crop pathology benchmarks) with live regional weather monitoring to deliver rapid diagnosis and early warning alerts.
              </p>
            </div>

            <div className="lg:col-span-5">
              <div className="rounded-xl overflow-hidden border border-[#E2E8DF] bg-[#ECF2E8]">
                <img
                  src={PLATFORM_IMAGERY.riceBlastLeaf}
                  alt="Close-up diagnostic view of rice leaf blast lesions"
                  referrerPolicy="no-referrer"
                  className="w-full h-72 object-cover"
                />
              </div>
            </div>
          </div>

          {/* 4 Pillars of Project Objectives */}
          <div className="pt-8 border-t border-[#E2E8DF] grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
            <div>
              <p className="font-mono text-xs font-semibold text-[#166534]">01. Importance</p>
              <h2 className="mt-2 font-display text-lg font-semibold text-[#14261C]">
                Why Detection Matters
              </h2>
              <p className="mt-2 text-sm text-[#4B5E52] leading-relaxed">
                Early identification prevents exponential pathogen spread, protects food supply stability, and reduces indiscriminate chemical fungicide usage.
              </p>
            </div>

            <div>
              <p className="font-mono text-xs font-semibold text-[#166534]">02. AI &amp; Computer Vision</p>
              <h2 className="mt-2 font-display text-lg font-semibold text-[#14261C]">
                How AI Helps Farmers
              </h2>
              <p className="mt-2 text-sm text-[#4B5E52] leading-relaxed">
                Automated image preprocessing and multimodal pathology vision classify leaf spot patterns in seconds right from a field smartphone photo.
              </p>
            </div>

            <div>
              <p className="font-mono text-xs font-semibold text-[#166534]">03. Loss Reduction</p>
              <h2 className="mt-2 font-display text-lg font-semibold text-[#14261C]">
                Cutting Yield Losses
              </h2>
              <p className="mt-2 text-sm text-[#4B5E52] leading-relaxed">
                Detecting Stage 1 lesions allows targeted pruning and bio-fungicide sprays before blight reaches fruit clusters, tubers, or grain panicles.
              </p>
            </div>

            <div>
              <p className="font-mono text-xs font-semibold text-[#166534]">04. Core Objectives</p>
              <h2 className="mt-2 font-display text-lg font-semibold text-[#14261C]">
                Unified Early Warning
              </h2>
              <p className="mt-2 text-sm text-[#4B5E52] leading-relaxed">
                Combine leaf diagnostics, persistent farm history, weather-driven humidity risk, and 7-crop protection guides in one accessible platform.
              </p>
            </div>
          </div>
        </div>

        {/* Contact Page Section */}
        <div id="contact-section" className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          <div className="lg:col-span-5 space-y-4">
            <div className="inline-flex items-center gap-2 text-sm font-medium text-[#166534]">
              <Mail className="w-4 h-4" />
              <span>Agronomy &amp; Technical Support</span>
            </div>
            <h2 className="font-display text-3xl font-bold tracking-tight text-[#14261C]">
              Contact Our Team
            </h2>
            <p className="text-base text-[#4B5E52] leading-relaxed">
              Have questions about crop disease model predictions, field dataset integration, or regional agricultural extension support? Send us a message directly.
            </p>
            <div className="p-5 rounded-xl bg-[#FEF9C3]/65 border border-[#EAB308]/35 text-sm text-[#574518] space-y-2">
              <p className="font-semibold text-[#713F12]">Project Presentation Support</p>
              <p>
                Supports Tomato, Potato, Rice, Maize, Cotton, Apple, and Grape leaf diagnostics with live Open-Meteo weather telemetry and persistent scan history.
              </p>
            </div>
          </div>

          <div className="lg:col-span-7 bg-white border border-[#E2E8DF] rounded-2xl p-6 sm:p-8">
            {ticketId && (
              <div
                role="status"
                className="mb-6 p-4 rounded-xl bg-[#F0FDF4] border border-[#BBF7D0] text-sm text-[#166534] flex items-start gap-3"
              >
                <CheckCircle2 className="w-5 h-5 shrink-0 mt-0.5" />
                <div>
                  <p className="font-semibold">Message received successfully</p>
                  <p className="mt-0.5 text-xs">
                    Reference Ticket: <span className="font-mono font-semibold">{ticketId}</span>. Thank you for reaching out to AgriGuard AI.
                  </p>
                </div>
              </div>
            )}

            {error && (
              <div
                role="alert"
                className="mb-5 p-3.5 rounded-lg bg-[#FEF2F2] border border-[#FECACA] text-sm text-[#991B1B]"
              >
                {error}
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label htmlFor="contact-name" className="block text-sm font-medium text-[#14261C] mb-1.5">
                    Name
                  </label>
                  <input
                    id="contact-name"
                    type="text"
                    required
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="Your full name"
                    className="w-full px-3.5 py-2.5 rounded-lg border border-[#CBD5C8] text-sm text-[#14261C] focus:outline-none focus:border-[#166534] focus:ring-2 focus:ring-[#166534]/15"
                  />
                </div>
                <div>
                  <label htmlFor="contact-email" className="block text-sm font-medium text-[#14261C] mb-1.5">
                    Email
                  </label>
                  <input
                    id="contact-email"
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="you@example.com"
                    className="w-full px-3.5 py-2.5 rounded-lg border border-[#CBD5C8] text-sm text-[#14261C] focus:outline-none focus:border-[#166534] focus:ring-2 focus:ring-[#166534]/15"
                  />
                </div>
              </div>

              <div>
                <label htmlFor="contact-message" className="block text-sm font-medium text-[#14261C] mb-1.5">
                  Message
                </label>
                <textarea
                  id="contact-message"
                  rows={5}
                  required
                  value={message}
                  onChange={(e) => setMessage(e.target.value)}
                  placeholder="Describe your crop, field condition, or technical inquiry..."
                  className="w-full px-3.5 py-2.5 rounded-lg border border-[#CBD5C8] text-sm text-[#14261C] focus:outline-none focus:border-[#166534] focus:ring-2 focus:ring-[#166534]/15"
                />
              </div>

              <button
                type="submit"
                disabled={submitting}
                className="inline-flex items-center justify-center gap-2 px-6 py-3 rounded-lg text-sm font-semibold text-white bg-[#166534] hover:bg-[#14532D] disabled:opacity-60 transition-colors cursor-pointer"
              >
                {submitting ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    <span>Sending Message...</span>
                  </>
                ) : (
                  <>
                    <Send className="w-4 h-4" />
                    <span>Submit Message</span>
                  </>
                )}
              </button>
            </form>
          </div>
        </div>
      </div>
    </section>
  );
}
