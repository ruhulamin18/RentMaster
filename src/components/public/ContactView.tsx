import React, { useEffect, useState } from 'react';
import { Building2, CheckCircle2, MapPin, MessageCircle, Phone, Send, User } from 'lucide-react';
import { LandlordInfo } from '../../types';
import { subscribePublicBuildingProfile } from '../../services/publicService';
import { cleanPhoneNumber, WHATSAPP_CONTACT_URL } from '../../utils/formatters';

interface ContactViewProps {
  landlord?: LandlordInfo;
}

const DEFAULT_PUBLIC_PROFILE: LandlordInfo = {
  houseName: 'Hazi Vila',
  houseNo: '',
  name: 'Hazi Md. Nazrul Islam',
  mobile: '01712011254',
  address: 'Ruppur, Shahzadpur, Sirajganj',
  postCode: '6770',
};

export const ContactView: React.FC<ContactViewProps> = ({ landlord }) => {
  const [liveProfile, setLiveProfile] = useState<Partial<LandlordInfo> | null>(null);
  const [inquiryName, setInquiryName] = useState('');
  const [inquiryPhone, setInquiryPhone] = useState('');
  const [inquiryMessage, setInquiryMessage] = useState('');
  const [inquirySent, setInquirySent] = useState(false);
  const [inquiryError, setInquiryError] = useState('');

  useEffect(() => {
    const unsubscribe = subscribePublicBuildingProfile((data) => {
      setLiveProfile(data);
    });
    return () => unsubscribe();
  }, []);

  const ownerName =
    liveProfile?.name || landlord?.name || DEFAULT_PUBLIC_PROFILE.name;
  const mobile =
    liveProfile?.mobile || landlord?.mobile || DEFAULT_PUBLIC_PROFILE.mobile;
  const houseName =
    liveProfile?.houseName || landlord?.houseName || DEFAULT_PUBLIC_PROFILE.houseName;
  const houseNo =
    liveProfile?.houseNo || landlord?.houseNo || DEFAULT_PUBLIC_PROFILE.houseNo;
  const address =
    liveProfile?.address || landlord?.address || DEFAULT_PUBLIC_PROFILE.address;
  const postCode =
    liveProfile?.postCode || landlord?.postCode || DEFAULT_PUBLIC_PROFILE.postCode;

  const cleanMobile = cleanPhoneNumber(mobile) || DEFAULT_PUBLIC_PROFILE.mobile;
  const buildingDisplay = houseNo ? `${houseName} (${houseNo})` : houseName;
  const inquiryWhatsAppMessage = [
    'ফ্ল্যাট ভাড়া বা তথ্যের জন্য যোগাযোগ',
    '',
    `নাম: ${inquiryName.trim()}`,
    `মোবাইল নম্বর: ${inquiryPhone.trim()}`,
    `বার্তা: ${inquiryMessage.trim()}`,
  ].join('\n');
  const inquiryWhatsAppUrl = `${WHATSAPP_CONTACT_URL}?text=${encodeURIComponent(
    inquiryWhatsAppMessage
  )}`;

  return (
    <section className="max-w-4xl mx-auto space-y-6">
      <div className="bg-white border border-[#E2E8F0] rounded-2xl p-6 sm:p-8">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-emerald-50 border border-emerald-200/70 text-[#059669] flex items-center justify-center shrink-0">
            <Phone className="w-5 h-5" strokeWidth={1.75} aria-hidden="true" />
          </div>
          <div>
            <h1 className="text-xl sm:text-2xl font-bold text-[#0F172A] tracking-tight">
              যোগাযোগ
            </h1>
            <p className="text-xs sm:text-sm text-[#475569] mt-0.5">
              {houseName}-র বাড়ির মালিকের সাথে সরাসরি যোগাযোগ করুন
            </p>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {/* Left Card: Owner & Building Details */}
        <div className="bg-white border border-[#E2E8F0] rounded-2xl p-6 space-y-5">
          <h2 className="text-base font-bold text-[#0F172A]">ভবন ও মালিকের তথ্য</h2>

          <div className="space-y-4">
            <div className="flex items-start gap-3">
              <div className="w-9 h-9 rounded-lg bg-slate-50 border border-[#E2E8F0] text-[#475569] flex items-center justify-center shrink-0">
                <User className="w-4 h-4" strokeWidth={1.75} aria-hidden="true" />
              </div>
              <div>
                <p className="text-xs font-medium text-[#475569]">বাড়ির মালিক</p>
                <p className="text-sm sm:text-base font-bold text-[#0F172A]">{ownerName}</p>
              </div>
            </div>

            <div className="flex items-start gap-3">
              <div className="w-9 h-9 rounded-lg bg-slate-50 border border-[#E2E8F0] text-[#475569] flex items-center justify-center shrink-0">
                <Phone className="w-4 h-4" strokeWidth={1.75} aria-hidden="true" />
              </div>
              <div>
                <p className="text-xs font-medium text-[#475569]">মোবাইল নম্বর</p>
                <p className="text-sm sm:text-base font-bold text-[#0F172A] tabular-nums">
                  {mobile}
                </p>
              </div>
            </div>

            <div className="flex items-start gap-3">
              <div className="w-9 h-9 rounded-lg bg-slate-50 border border-[#E2E8F0] text-[#475569] flex items-center justify-center shrink-0">
                <Building2 className="w-4 h-4" strokeWidth={1.75} aria-hidden="true" />
              </div>
              <div>
                <p className="text-xs font-medium text-[#475569]">ভবন</p>
                <p className="text-sm sm:text-base font-bold text-[#0F172A]">{buildingDisplay}</p>
              </div>
            </div>

            {address && (
              <div className="flex items-start gap-3">
                <div className="w-9 h-9 rounded-lg bg-slate-50 border border-[#E2E8F0] text-[#475569] flex items-center justify-center shrink-0">
                  <MapPin className="w-4 h-4" strokeWidth={1.75} aria-hidden="true" />
                </div>
                <div>
                  <p className="text-xs font-medium text-[#475569]">ঠিকানা</p>
                  <p className="text-sm font-semibold text-[#0F172A]">{address}</p>
                </div>
              </div>
            )}

            {postCode && (
              <div className="flex items-start gap-3">
                <div className="w-9 h-9 rounded-lg bg-slate-50 border border-[#E2E8F0] text-[#475569] flex items-center justify-center shrink-0">
                  <MapPin className="w-4 h-4" strokeWidth={1.75} aria-hidden="true" />
                </div>
                <div>
                  <p className="text-xs font-medium text-[#475569]">পোস্ট কোড</p>
                  <p className="text-sm font-semibold text-[#0F172A] tabular-nums">{postCode}</p>
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Right Card: Direct Action Buttons */}
        <div className="bg-white border border-[#E2E8F0] rounded-2xl p-6 flex flex-col justify-between gap-5">
          <div className="space-y-1.5">
            <h2 className="text-base font-bold text-[#0F172A]">তাৎক্ষণিক যোগাযোগ</h2>
            <p className="text-sm text-[#475569] leading-relaxed">
              ভাড়া, মেমো, খালি ফ্ল্যাট বা যেকোনো প্রয়োজনে সরাসরি কল অথবা WhatsApp-এ মেসেজ দিন।
            </p>
          </div>

          <div className="space-y-3">
            <a
              href={`tel:${cleanMobile}`}
              className="min-h-[44px] w-full bg-[#059669] hover:bg-[#047857] text-white font-semibold px-5 py-3 rounded-xl text-sm transition-colors flex items-center justify-center gap-2 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#059669] focus-visible:ring-offset-2"
            >
              <Phone className="w-4 h-4" strokeWidth={1.75} aria-hidden="true" />
              <span>সরাসরি কল করুন</span>
            </a>

            <a
              href={WHATSAPP_CONTACT_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="min-h-[44px] w-full bg-white hover:bg-slate-50 text-[#0F172A] border border-[#E2E8F0] hover:border-slate-300 font-semibold px-5 py-3 rounded-xl text-sm transition-colors flex items-center justify-center gap-2 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#059669] focus-visible:ring-offset-2"
            >
              <MessageCircle className="w-4 h-4 text-[#059669]" strokeWidth={1.75} aria-hidden="true" />
              <span>WhatsApp-এ মেসেজ দিন</span>
            </a>
          </div>
        </div>
      </div>

      {/* Inquiry Form */}
      <div className="bg-white border border-[#E2E8F0] rounded-2xl p-6 space-y-4">
        <div>
          <h2 className="text-xl sm:text-2xl font-bold text-[#0F172A]">
            ফ্ল্যাট ভাড়া বা তথ্যের জন্য যোগাযোগ করুন
          </h2>
          <p className="text-xs text-[#475569] mt-0.5">
          খালি ফ্ল্যাট বা ভাড়া সংক্রান্ত যেকোনো প্রশ্ন থাকলে নিচের তথ্যগুলো পূরণ করে সরাসরি WhatsApp-এ পাঠান।
          </p>
        </div>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (!inquiryName.trim() || !inquiryPhone.trim() || !inquiryMessage.trim()) {
              setInquiryError('নাম, মোবাইল নম্বর ও বার্তা পূরণ করুন।');
              return;
            }
            setInquiryError('');
            window.open(inquiryWhatsAppUrl, '_blank', 'noopener,noreferrer');
            setInquirySent(true);
          }}
          className="space-y-3"
        >
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <input
              type="text"
              placeholder="আপনার নাম *"
              value={inquiryName}
              onChange={(e) => {
                setInquirySent(false);
                setInquiryError('');
                setInquiryName(e.target.value);
              }}
              required
              className="w-full h-11 px-3.5 rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] focus:bg-white focus:border-[#059669] outline-none text-sm font-medium text-[#0F172A]"
            />
            <input
              type="tel"
              placeholder="মোবাইল নম্বর *"
              value={inquiryPhone}
              onChange={(e) => {
                setInquirySent(false);
                setInquiryError('');
                setInquiryPhone(e.target.value);
              }}
              required
              className="w-full h-11 px-3.5 rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] focus:bg-white focus:border-[#059669] outline-none text-sm font-medium text-[#0F172A]"
            />
          </div>
          <textarea
            rows={3}
            placeholder="আপনার বার্তা বা কোন ফ্ল্যাট সম্পর্কে জানতে চান তা লিখুন *"
            value={inquiryMessage}
            onChange={(e) => {
              setInquirySent(false);
              setInquiryError('');
              setInquiryMessage(e.target.value);
            }}
            required
            className="w-full p-3.5 rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] focus:bg-white focus:border-[#059669] outline-none text-sm font-medium text-[#0F172A] resize-none"
          />

          {inquiryError && (
            <p role="alert" className="text-xs font-semibold text-rose-700">
              {inquiryError}
            </p>
          )}

          {inquirySent && (
            <div className="rounded-xl bg-emerald-50 border border-emerald-200 px-3.5 py-2.5 flex items-center gap-2 text-xs font-semibold text-emerald-800">
              <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
              <span>আপনার বার্তাটি WhatsApp-এর মাধ্যমে পাঠানোর জন্য প্রস্তুত হয়েছে।</span>
            </div>
          )}

          <button
            type="submit"
            className="min-h-[44px] px-5 py-2.5 rounded-xl bg-[#059669] hover:bg-[#047857] text-white text-sm font-semibold inline-flex items-center gap-2 transition-colors cursor-pointer"
          >
            <Send className="w-4 h-4" strokeWidth={1.75} />
            <span>WhatsApp-এ মেসেজ পাঠান</span>
          </button>
        </form>
      </div>
    </section>
  );
};
