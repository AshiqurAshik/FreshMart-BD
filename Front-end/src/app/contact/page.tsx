'use client';

import { useState } from 'react';
import Link from 'next/link';
import {
  Mail,
  Phone,
  MapPin,
  Clock,
  Send,
  MessageCircle,
  ArrowRight,
} from 'lucide-react';

export default function ContactPage() {
  const [formData, setFormData] = useState({
    name: '',
    email: '',
    subject: '',
    message: '',
  });

  const handleChange = (
    e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>,
  ) => {
    setFormData({
      ...formData,
      [e.target.name]: e.target.value,
    });
  };

  const handleSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    console.log('Contact Form:', formData);
  };

  return (
    <main className="min-h-screen bg-page-bg">
      <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
        {/* Hero Heading */}
        <div className="mb-12 text-center">
          <span className="inline-flex items-center gap-2 rounded-full bg-soft-aqua px-4 py-2 text-sm font-semibold text-brand-teal">
            <MessageCircle size={16} />
            We'd Love to Hear From You
          </span>

          <h1 className="mt-5 text-3xl font-bold tracking-tight text-text-heading sm:text-4xl lg:text-5xl">
            Get in Touch With Us
          </h1>

          <p className="mx-auto mt-4 max-w-2xl text-sm leading-7 text-text-secondary sm:text-base">
            Have a question about our products or need help with an order? Our
            team is here to help you with anything you need.
          </p>
        </div>

        {/* Contact Layout */}
        <div className="grid grid-cols-1 gap-8 lg:grid-cols-5">
          {/* Contact Information */}
          <section className="relative overflow-hidden rounded-2xl bg-text-heading p-7 text-white sm:p-9 lg:col-span-2">
            <div className="relative z-10">
              <h2 className="text-2xl font-bold">Contact Information</h2>

              <p className="mt-3 text-sm leading-7 text-soft-aqua">
                Reach out to us through any of the following channels. We're
                always happy to assist you.
              </p>

              <div className="mt-10 space-y-8">
                {/* Email */}
                <div className="flex items-start gap-4">
                  <div className="rounded-xl bg-white/15 p-3 text-brand-aqua">
                    <Mail size={21} />
                  </div>

                  <div>
                    <p className="text-sm text-soft-aqua">Email Us</p>

                    <a
                      href="mailto:hello@aiub.edu"
                      className="mt-1 block font-semibold transition hover:text-soft-aqua"
                    >
                      hello@aiub.edu
                    </a>
                  </div>
                </div>

                {/* Phone */}
                <div className="flex items-start gap-4">
                  <div className="rounded-xl bg-white/15 p-3 text-brand-aqua">
                    <Phone size={21} />
                  </div>

                  <div>
                    <p className="text-sm text-soft-aqua">Call Us</p>

                    <p className="mt-1 font-semibold">+880 1XXX-XXXXXX</p>
                  </div>
                </div>

                {/* Location */}
                <div className="flex items-start gap-4">
                  <div className="rounded-xl bg-white/15 p-3 text-brand-aqua">
                    <MapPin size={21} />
                  </div>

                  <div>
                    <p className="text-sm text-soft-aqua">Our Location</p>

                    <p className="mt-1 font-semibold">Dhaka, Bangladesh</p>
                  </div>
                </div>

                {/* Working Hours */}
                <div className="flex items-start gap-4">
                  <div className="rounded-xl bg-white/15 p-3 text-brand-aqua">
                    <Clock size={21} />
                  </div>

                  <div>
                    <p className="text-sm text-soft-aqua">Working Hours</p>

                    <p className="mt-1 font-semibold">Everyday, 9 AM – 10 PM</p>
                  </div>
                </div>
              </div>

              {/* Social Links */}
              <div className="mt-12 border-t border-white/20 pt-7">
                <p className="mb-4 text-sm font-semibold">Follow Us</p>

                <div className="flex gap-3">
                  <a
                    href="#"
                    aria-label="Facebook"
                    className="flex h-11 w-11 items-center justify-center rounded-lg bg-white/15 text-sm font-bold transition hover:bg-card-surface hover:text-brand-teal"
                  >
                    f
                  </a>

                  <a
                    href="#"
                    aria-label="Instagram"
                    className="flex h-11 w-11 items-center justify-center rounded-lg bg-white/15 text-sm font-bold transition hover:bg-card-surface hover:text-brand-teal"
                  >
                    IG
                  </a>
                </div>
              </div>
            </div>

            {/* Decorative Circles */}
            <div className="absolute -bottom-20 -right-16 h-64 w-64 rounded-full border-[35px] border-brand-aqua/15" />

            <div className="absolute -right-10 -top-16 h-48 w-48 rounded-full bg-brand-aqua/10" />
          </section>

          {/* Contact Form */}
          <section className="rounded-2xl border border-border-subtle bg-card-surface p-7 shadow-sm sm:p-9 lg:col-span-3">
            <div className="mb-8">
              <h2 className="text-2xl font-bold text-text-heading">
                Send Us a Message
              </h2>

              <p className="mt-2 text-sm text-text-secondary">
                Fill out the form below and we'll get back to you soon.
              </p>
            </div>

            <form onSubmit={handleSubmit} className="space-y-6">
              {/* Name and Email */}
              <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
                <div>
                  <label className="mb-2 block text-sm font-semibold text-text-heading">
                    Your Name
                  </label>

                  <input
                    type="text"
                    name="name"
                    value={formData.name}
                    onChange={handleChange}
                    placeholder="Enter your name"
                    required
                    className="w-full rounded-xl border border-border-subtle bg-page-bg px-4 py-3.5 text-sm text-text-body outline-none transition placeholder:text-text-secondary focus:border-brand-teal focus:bg-card-surface"
                  />
                </div>

                <div>
                  <label className="mb-2 block text-sm font-semibold text-text-heading">
                    Email Address
                  </label>

                  <input
                    type="email"
                    name="email"
                    value={formData.email}
                    onChange={handleChange}
                    placeholder="Enter your email"
                    required
                    className="w-full rounded-xl border border-border-subtle bg-page-bg px-4 py-3.5 text-sm text-text-body outline-none transition placeholder:text-text-secondary focus:border-brand-teal focus:bg-card-surface"
                  />
                </div>
              </div>

              {/* Subject */}
              <div>
                <label className="mb-2 block text-sm font-semibold text-text-heading">
                  Subject
                </label>

                <input
                  type="text"
                  name="subject"
                  value={formData.subject}
                  onChange={handleChange}
                  placeholder="What is this about?"
                  required
                  className="w-full rounded-xl border border-border-subtle bg-page-bg px-4 py-3.5 text-sm text-text-body outline-none transition placeholder:text-text-secondary focus:border-brand-teal focus:bg-card-surface"
                />
              </div>

              {/* Message */}
              <div>
                <label className="mb-2 block text-sm font-semibold text-text-heading">
                  Your Message
                </label>

                <textarea
                  name="message"
                  value={formData.message}
                  onChange={handleChange}
                  placeholder="Write your message here..."
                  rows={6}
                  required
                  className="w-full resize-none rounded-xl border border-border-subtle bg-page-bg px-4 py-3.5 text-sm text-text-body outline-none transition placeholder:text-text-secondary focus:border-brand-teal focus:bg-card-surface"
                />
              </div>

              {/* Submit Button */}
              <button
                type="submit"
                className="flex w-full items-center justify-center gap-2 rounded-xl bg-brand-teal py-4 font-semibold text-white transition hover:bg-brand-teal-hover sm:w-auto sm:px-8"
              >
                Send Message
                <Send size={17} />
              </button>
            </form>
          </section>
        </div>

        {/* Bottom Section */}
        <div className="mt-10 rounded-2xl border border-border-subtle bg-card-surface p-7 text-center sm:p-10">
          <h2 className="text-xl font-bold text-text-heading">
            Need Help With Your Order?
          </h2>

          <p className="mx-auto mt-2 max-w-xl text-sm leading-6 text-text-secondary">
            Our support team is ready to help you with product questions,
            delivery information, and order-related concerns.
          </p>

          <a
            href="mailto:hello@aiub.edu"
            className="mt-5 inline-flex items-center gap-2 font-semibold text-brand-teal transition hover:text-brand-teal-hover"
          >
            Email Our Support Team
            <ArrowRight size={17} />
          </a>
        </div>
      </div>
    </main>
  );
}
