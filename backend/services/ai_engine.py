import re

class AIEngine:
    @staticmethod
    def predict_deal(lead):
        """
        Runs the rule-based prediction engine on a lead instance.
        Returns a dict: {
            'prediction_score': float,
            'risk_level': str,
            'recommendation': str,
            'factors': {
                'positive': list,
                'negative': list
            }
        }
        """
        # Hard limits for Won/Lost states
        if lead.status == 'Won':
            return {
                'prediction_score': 100.0,
                'risk_level': 'Low',
                'recommendation': 'Deal is won. Transition the account to the client onboarding team.',
                'factors': {
                    'positive': ['Deal has been marked as WON.'],
                    'negative': []
                }
            }
        elif lead.status == 'Lost':
            return {
                'prediction_score': 0.0,
                'risk_level': 'High',
                'recommendation': 'Deal is lost. Conduct a post-mortem review and set a reminder to re-engage in 6 months.',
                'factors': {
                    'positive': [],
                    'negative': ['Deal has been marked as LOST.']
                }
            }

        # Initialize factors
        pos_factors = []
        neg_factors = []

        # 1. Base Score
        base_score = 35.0
        
        # 2. Engagement Score (Scale 1-10)
        engagement_val = lead.engagement_score or 1
        engagement_contrib = engagement_val * 3.5
        if engagement_val >= 8:
            pos_factors.append(f"Excellent engagement levels (Score: {engagement_val}/10)")
        elif engagement_val <= 3:
            neg_factors.append(f"Critical risk: Very low client engagement (Score: {engagement_val}/10)")
        else:
            pos_factors.append(f"Moderate client engagement (Score: {engagement_val}/10)")

        # 3. Lead Source Quality
        source = lead.source or 'Website'
        source_contrib = 0
        if source == 'Referral':
            source_contrib = 15.0
            pos_factors.append("High-converting channel: Referral lead")
        elif source == 'Website':
            source_contrib = 8.0
            pos_factors.append("Organic inbound channel: Website lead")
        elif source == 'Event':
            source_contrib = 5.0
            pos_factors.append("Warm channel: Event meeting lead")
        elif source == 'LinkedIn':
            source_contrib = -2.0
        elif source == 'Cold Email':
            source_contrib = -7.0
            neg_factors.append("Low-converting channel: Cold email source")

        # 4. Industry Growth Trends
        industry = lead.industry or 'Other'
        industry_contrib = 0
        if industry in ['Tech', 'Healthcare']:
            industry_contrib = 5.0
            pos_factors.append(f"High-growth sector: {industry}")
        elif industry == 'Finance':
            industry_contrib = 3.0
            pos_factors.append(f"Stable high-value sector: {industry}")
        elif industry == 'Retail':
            industry_contrib = -5.0
            neg_factors.append("Macro headwinds: Retail industry vertical")
        elif industry == 'Energy':
            industry_contrib = 2.0

        # 5. Deal Value Risk adjustments
        deal_value = lead.deal_value or 0.0
        value_contrib = 0
        if deal_value > 100000:
            if engagement_val >= 8:
                value_contrib = 10.0
                pos_factors.append("High deal value backed by strong relationship engagement")
            elif engagement_val < 5:
                value_contrib = -25.0
                neg_factors.append("Severe risk: Six-figure deal value with low client engagement")
            else:
                value_contrib = -10.0
                neg_factors.append("Enterprise scale deal demands higher engagement")
        elif 20000 <= deal_value <= 100000:
            if engagement_val >= 6:
                value_contrib = 5.0
            elif engagement_val < 4:
                value_contrib = -10.0
                neg_factors.append("Mid-market deal value with sub-par customer response")

        # 6. Status/Stage Progression
        status = lead.status or 'New'
        status_contrib = 0
        if status == 'Proposal':
            status_contrib = 20.0
            pos_factors.append("Late sales stage: Proposal sent and under review")
        elif status == 'Qualified':
            status_contrib = 10.0
            pos_factors.append("Intermediate sales stage: Lead is fully qualified")
        elif status == 'Contacted':
            status_contrib = 5.0
            pos_factors.append("Early sales stage: Initial contact established")
        elif status == 'New':
            status_contrib = 0.0
            neg_factors.append("Fresh lead: Still in introductory 'New' status")

        # 7. Note Sentiment & Intent Analysis (Mock NLP)
        notes = (lead.notes or "").lower()
        notes_contrib = 0
        
        # Positive indicators
        positive_keywords = {
            'budget approved': (8.0, "Notes highlight approved budget"),
            'decision maker': (6.0, "Key decision maker identified/engaged"),
            'interested': (4.0, "Client shows high interest"),
            'demo done': (7.0, "Product demonstration successfully completed"),
            'loves it': (8.0, "Highly positive client sentiment during calls"),
            'urgency': (5.0, "Customer demonstrates high purchase urgency")
        }
        for kw, (bonus, desc) in positive_keywords.items():
            if re.search(r'\b' + re.escape(kw) + r'\b', notes):
                notes_contrib += bonus
                pos_factors.append(desc)

        # Negative indicators
        negative_keywords = {
            'no budget': (-15.0, "Notes flag lack of budget / budget constraints"),
            'no response': (-10.0, "Notes flag multiple non-responsive attempts"),
            'not interested': (-12.0, "Client expressed lack of interest"),
            'competitor': (-8.0, "Deal is competitive; customer evaluating alternatives"),
            'delay': (-5.0, "Deal timeline delayed by customer"),
            'postponed': (-7.0, "Decision has been postponed")
        }
        for kw, (penalty, desc) in negative_keywords.items():
            if re.search(r'\b' + re.escape(kw) + r'\b', notes):
                notes_contrib += penalty
                neg_factors.append(desc)

        # Calculate raw total
        total = base_score + engagement_contrib + source_contrib + industry_contrib + value_contrib + status_contrib + notes_contrib
        
        # Clamp score between 5.0% and 98.0%
        score = max(5.0, min(98.0, total))

        # Risk Classification
        # High Risk conditions:
        # - Probability low (< 40%)
        # - Or high value with low engagement
        # - Or critical blockers (no budget, competitor)
        if score < 40.0 or (deal_value > 100000 and engagement_val < 5) or 'no budget' in notes or 'not interested' in notes:
            risk_level = 'High'
        elif score >= 75.0 and engagement_val >= 7:
            risk_level = 'Low'
        else:
            risk_level = 'Medium'

        # Generate recommendation
        recommendation = ""
        if risk_level == 'High':
            if engagement_val < 5:
                recommendation = f"Critical follow-up required. Schedule a touchpoint call to rebuild engagement (current engagement is {engagement_val}/10)."
            elif 'no budget' in notes:
                recommendation = "Budget blocker identified. Propose a flexible payment structure, scaled-down tier, or limited pilot program."
            elif 'competitor' in notes:
                recommendation = "Competitor threat. Arrange a specialized product demo showcasing our unique value propositions and differentiation."
            else:
                recommendation = "Deal health is low. Re-evaluate customer pain points and verify decision-maker alignment before dedicating more sales resources."
        elif risk_level == 'Medium':
            if status in ['New', 'Contacted']:
                recommendation = "Advance the sales stage. Focus on scheduling a detailed discovery call and qualification process."
            else:
                recommendation = "Maintain momentum. Send customer case studies highlighting success stories in the " + industry + " sector."
        else: # Low Risk
            if status != 'Proposal':
                recommendation = "Strong buy signals. Fast-track the proposal generation and pricing proposal to close the deal."
            else:
                recommendation = "Deal is ready to close. Send the final agreement draft and schedule a contract review meeting."

        return {
            'prediction_score': round(score, 1),
            'risk_level': risk_level,
            'recommendation': recommendation,
            'factors': {
                'positive': pos_factors[:4],  # limit to top 4 factors
                'negative': neg_factors[:4]   # limit to top 4 factors
            }
        }
