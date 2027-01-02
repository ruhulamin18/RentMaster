import React, { useRef, useState } from 'react';
import { searchReceipts } from '../services/firebase';
import { ReceiptRecord } from '../types';
import { deduplicateReceipts } from '../utils/formatters';

export const useReceiptSearch = () => {
  const [searchQuery, setSearchQuery] = useState('');
  const [landlordSearchFilter, setLandlordSearchFilter] = useState('');
  const [searchResults, setSearchResults] = useState<ReceiptRecord[]>([]);
  const [isSearching, setIsSearching] = useState(false);
  const [hasSearched, setHasSearched] = useState(false);
  const latestRequestIdRef = useRef(0);

  const handleSearch = async (
    e?: React.FormEvent,
    customTerm?: string,
    customLandlordFilter?: string
  ) => {
    if (e) e.preventDefault();
    const requestId = ++latestRequestIdRef.current;
    const term = (customTerm !== undefined ? customTerm : searchQuery).trim().toLowerCase();
    const lFilter = (
      customLandlordFilter !== undefined ? customLandlordFilter : landlordSearchFilter
    )
      .trim()
      .toLowerCase();

    if (!term && !lFilter) {
      setSearchResults([]);
      setHasSearched(true);
      setIsSearching(false);
      return;
    }

    setSearchResults([]);
    setIsSearching(true);
    setHasSearched(true);
    try {
      const cloudResults = await searchReceipts(term, lFilter);
      if (requestId !== latestRequestIdRef.current) return;
      setSearchResults(deduplicateReceipts(cloudResults));
    } catch (err) {
      if (requestId !== latestRequestIdRef.current) return;
      console.error('Search failed:', err);
      setSearchResults([]);
    } finally {
      if (requestId === latestRequestIdRef.current) {
        setIsSearching(false);
      }
    }
  };

  return {
    searchQuery,
    setSearchQuery,
    landlordSearchFilter,
    setLandlordSearchFilter,
    searchResults,
    isSearching,
    hasSearched,
    handleSearch,
  };
};
