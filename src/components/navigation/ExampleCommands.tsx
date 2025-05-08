
import React from 'react';

const ExampleCommands: React.FC = () => {
  return (
    <div className="bg-blindmate-lightGray p-6 rounded-lg mb-8">
      <h2 className="text-xl font-semibold text-blindmate-darkBlue mb-4">Example commands:</h2>
      <ul className="space-y-2 text-blindmate-darkGray">
        <li>"Take me to the nearest pharmacy"</li>
        <li>"How do I get to Central Park?"</li>
        <li>"Navigate to 123 Main Street"</li>
        <li>"Take me home"</li>
      </ul>
    </div>
  );
};

export default ExampleCommands;
