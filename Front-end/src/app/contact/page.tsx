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
    <main className="min-h-screen bg-[#f5fbfc]">
      <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
        {/* Hero Heading */}
        <div className="mb-12 text-center">
          <span className="inline-flex items-center gap-2 rounded-full bg-[#edf7fd] px-4 py-2 text-sm font-semibold text-[#0b6fd0]">
            <MessageCircle size={16} />
            We'd Love to Hear From You
          </span>

          <h1 className="mt-5 text-3xl font-bold tracking-tight text-[#041d4d] sm:text-4xl lg:text-5xl">
            Get in Touch With Us
          </h1>

          <p className="mx-auto mt-4 max-w-2xl text-sm leading-7 text-[#8ca5b8] sm:text-base">
            Have a question about our products or need help with an order? Our
            team is here to help you with anything you need.
          </p>
        </div>

        {/* Contact Layout */}
        <div className="grid grid-cols-1 gap-8 lg:grid-cols-5">
          {/* Contact Information */}
          <section className="relative overflow-hidden rounded-2xl bg-[#0b6fd0] p-7 text-white sm:p-9 lg:col-span-2">
            <div className="relative z-10">
              <h2 className="text-2xl font-bold">Contact Information</h2>

              <p className="mt-3 text-sm leading-7 text-blue-100">
                Reach out to us through any of the following channels. We're
                always happy to assist you.
              </p>

              <div className="mt-10 space-y-8">
                {/* Email */}
                <div className="flex items-start gap-4">
                  <div className="rounded-xl bg-white/15 p-3">
                    <Mail size={21} />
                  </div>

                  <div>
                    <p className="text-sm text-blue-100">Email Us</p>

                    <a
                      href="mailto:hello@aiub.edu"
                      className="mt-1 block font-semibold transition hover:text-blue-100"
                    >
                      hello@aiub.edu
                    </a>
                  </div>
                </div>

                {/* Phone */}
                <div className="flex items-start gap-4">
                  <div className="rounded-xl bg-white/15 p-3">
                    <Phone size={21} />
                  </div>

                  <div>
                    <p className="text-sm text-blue-100">Call Us</p>

                    <p className="mt-1 font-semibold">+880 1XXX-XXXXXX</p>
                  </div>
                </div>

                {/* Location */}
                <div className="flex items-start gap-4">
                  <div className="rounded-xl bg-white/15 p-3">
                    <MapPin size={21} />
                  </div>

                  <div>
                    <p className="text-sm text-blue-100">Our Location</p>

                    <p className="mt-1 font-semibold">Dhaka, Bangladesh</p>
                  </div>
                </div>

                {/* Working Hours */}
                <div className="flex items-start gap-4">
                  <div className="rounded-xl bg-white/15 p-3">
                    <Clock size={21} />
                  </div>

                  <div>
                    <p className="text-sm text-blue-100">Working Hours</p>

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
                    className="flex h-11 w-11 items-center justify-center rounded-lg bg-white/15 text-sm font-bold transition hover:bg-white hover:text-[#0b6fd0]"
                  >
                    f
                  </a>

                  <a
                    href="#"
                    aria-label="Instagram"
                    className="flex h-11 w-11 items-center justify-center rounded-lg bg-white/15 text-sm font-bold transition hover:bg-white hover:text-[#0b6fd0]"
                  >
                    IG
                  </a>
                </div>
              </div>
            </div>

            {/* Decorative Circles */}
            <div className="absolute -bottom-20 -right-16 h-64 w-64 rounded-full border-[35px] border-white/10" />

            <div className="absolute -right-10 -top-16 h-48 w-48 rounded-full bg-white/5" />
          </section>

          {/* Contact Form */}
          <section className="rounded-2xl border border-[#d4ecfa] bg-white p-7 shadow-sm sm:p-9 lg:col-span-3">
            <div className="mb-8">
              <h2 className="text-2xl font-bold text-[#041d4d]">
                Send Us a Message
              </h2>

              <p className="mt-2 text-sm text-[#8ca5b8]">
                Fill out the form below and we'll get back to you soon.
              </p>
            </div>

            <form onSubmit={handleSubmit} className="space-y-6">
              {/* Name and Email */}
              <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
                <div>
                  <label className="mb-2 block text-sm font-semibold text-[#041d4d]">
                    Your Name
                  </label>

                  <input
                    type="text"
                    name="name"
                    value={formData.name}
                    onChange={handleChange}
                    placeholder="Enter your name"
                    required
                    className="w-full rounded-xl border border-[#d4ecfa] bg-[#f5fbfc] px-4 py-3.5 text-sm text-[#041d4d] outline-none transition placeholder:text-[#8ca5b8] focus:border-[#0b6fd0] focus:bg-white"
                  />
                </div>

                <div>
                  <label className="mb-2 block text-sm font-semibold text-[#041d4d]">
                    Email Address
                  </label>

                  <input
                    type="email"
                    name="email"
                    value={formData.email}
                    onChange={handleChange}
                    placeholder="Enter your email"
                    required
                    className="w-full rounded-xl border border-[#d4ecfa] bg-[#f5fbfc] px-4 py-3.5 text-sm text-[#041d4d] outline-none transition placeholder:text-[#8ca5b8] focus:border-[#0b6fd0] focus:bg-white"
                  />
                </div>
              </div>

              {/* Subject */}
              <div>
                <label className="mb-2 block text-sm font-semibold text-[#041d4d]">
                  Subject
                </label>

                <input
                  type="text"
                  name="subject"
                  value={formData.subject}
                  onChange={handleChange}
                  placeholder="What is this about?"
                  required
                  className="w-full rounded-xl border border-[#d4ecfa] bg-[#f5fbfc] px-4 py-3.5 text-sm text-[#041d4d] outline-none transition placeholder:text-[#8ca5b8] focus:border-[#0b6fd0] focus:bg-white"
                />
              </div>

              {/* Message */}
              <div>
                <label className="mb-2 block text-sm font-semibold text-[#041d4d]">
                  Your Message
                </label>

                <textarea
                  name="message"
                  value={formData.message}
                  onChange={handleChange}
                  placeholder="Write your message here..."
                  rows={6}
                  required
                  className="w-full resize-none rounded-xl border border-[#d4ecfa] bg-[#f5fbfc] px-4 py-3.5 text-sm text-[#041d4d] outline-none transition placeholder:text-[#8ca5b8] focus:border-[#0b6fd0] focus:bg-white"
                />
              </div>

              {/* Submit Button */}
              <button
                type="submit"
                className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#0b6fd0] py-4 font-semibold text-white transition hover:bg-[#1a86eb] sm:w-auto sm:px-8"
              >
                Send Message
                <Send size={17} />
              </button>
            </form>
          </section>
        </div>

        {/* Bottom Section */}
        <div className="mt-10 rounded-2xl border border-[#d4ecfa] bg-white p-7 text-center sm:p-10">
          <h2 className="text-xl font-bold text-[#041d4d]">
            Need Help With Your Order?
          </h2>

          <p className="mx-auto mt-2 max-w-xl text-sm leading-6 text-[#8ca5b8]">
            Our support team is ready to help you with product questions,
            delivery information, and order-related concerns.
          </p>

          <a
            href="mailto:hello@aiub.edu"
            className="mt-5 inline-flex items-center gap-2 font-semibold text-[#0b6fd0] transition hover:text-[#1a86eb]"
          >
            Email Our Support Team
            <ArrowRight size={17} />
          </a>
        </div>
      </div>
    </main>
  );
}
