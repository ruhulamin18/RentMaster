import React, { useState } from 'react';
import { searchReceipts } from '../services/firebase';
import { ReceiptRecord } from '../types';

export const useReceiptSearch = () => {
  const [searchQuery, setSearchQuery] = useState('');
  const [landlordSearchFilter, setLandlordSearchFilter] = useState('');
  const [searchResults, setSearchResults] = useState<ReceiptRecord[]>([]);
  const [isSearching, setIsSearching] = useState(false);
  const [hasSearched, setHasSearched] = useState(false);

  const handleSearch = async (
    e?: React.FormEvent,
    customTerm?: string,
    customLandlordFilter?: string
  ) => {
    if (e) e.preventDefault();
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

    setIsSearching(true);
    setHasSearched(true);
    try {
      const cloudResults = await searchReceipts(term, lFilter);
      setSearchResults(cloudResults);
    } catch (err) {
      console.error('Search failed:', err);
      setSearchResults([]);
    } finally {
      setIsSearching(false);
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
