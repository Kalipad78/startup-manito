import React from 'react';
import { Participant } from '../types';

interface ProfileCardProps {
  participant: Participant;
  isCompact?: boolean;
}

export const ProfileCard: React.FC<ProfileCardProps> = ({ participant, isCompact = false }) => {
  return (
    <div className="bg-white rounded-2xl p-5 border border-slate-100 shadow-sm relative overflow-hidden group">
      <div className="absolute top-0 right-0 w-24 h-24 bg-indigo-50 rounded-bl-full -mr-8 -mt-8 transition-transform group-hover:scale-110" />
      
      <div className="relative z-10">
        <div className="flex items-start justify-between mb-2">
          <div>
            <h3 className="text-lg font-bold text-slate-800">{participant.name}</h3>
            <p className="text-sm text-indigo-600 font-medium">{participant.role} @ {participant.startupName}</p>
          </div>
          <div className="bg-indigo-100 text-indigo-700 text-xs font-bold px-2 py-1 rounded-md">
            FOUNDER
          </div>
        </div>

        {!isCompact && (
          <div className="mt-4 space-y-3">
            <div>
              <p className="text-xs font-semibold text-slate-400 uppercase tracking-wider mb-1">좋아하는 것 / 관심사</p>
              <p className="text-sm text-slate-600 bg-slate-50 p-2 rounded-lg">{participant.interests}</p>
            </div>
            <div>
              <p className="text-xs font-semibold text-slate-400 uppercase tracking-wider mb-1">나의 특징 / TMI</p>
              <p className="text-sm text-slate-600 bg-slate-50 p-2 rounded-lg">{participant.characteristics}</p>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};