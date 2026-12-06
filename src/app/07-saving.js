  /* ---------- saving ---------- */
  async function guard(fn){
    try{await fn();return true}catch(e){
      var c=e&&e.code;
      say(c==='invalid_argument'?'You can see this list but not change it. Ask the owner for edit access.':
          c==='quota_exceeded'?'The list is full. Delete a plant you no longer sell first.':
          'That did not save. Check your connection and try again.',true);
      return false;
    }
  }